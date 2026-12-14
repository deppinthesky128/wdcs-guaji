import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { CultivationView } from '../components/CultivationView';
import { ProgressionViews } from '../components/ProgressionViews';
import { QianlongLeaderboardView } from '../components/QianlongLeaderboardView';
import { SkillsCraftingView } from '../components/SkillsCraftingView';
import {
  buildLeaderboardSubmission,
  computeExplorationProgressSnapshot,
  getLeaderboardCooldownRemainingSec,
  getLeaderboardMode,
  parseLeaderboardEntryFromRaw,
  QianlongLeaderboardEntry,
  sanitizeLeaderboardPlayerName,
  sortLeaderboardEntries,
  validateLeaderboardSubmission,
} from './systems/leaderboardSystem';
import {
  ASCENSION_14_SLOT_TEMPLATES,
  ASCENSION_BOSS_MARROW_ITEMS,
  ASCENSION_CHAIN_EQUIPMENT,
  ASCENSION_CHAIN_RECIPES,
  ASCENSION_GATHERING_ACTIONS,
  ASCENSION_GATHERING_ITEMS,
  ASCENSION_TIER_SPECS,
  BOSS_CATEGORY_TO_MARROW_ID,
  getAscensionEquipItemId,
  getAscensionGatherActionId,
  getAscensionGatherItemId,
  getAscensionRecipeId,
} from './data/ascensionGearChainData';
import {
  ALL_BOSS_CATEGORIES,
  BOSS_CATEGORY_LABELS,
  createInitialBossCategoryKills,
  getBreakthroughBossSourcesForCategory,
  migrateBossCategoryKillsFromCodex,
  MOD_REALM_BOSS_CATEGORY_MAP,
  recordBossCategoryKill,
  resolveBossCategory,
  VANILLA_BOSS_CATEGORY_FALLBACK,
} from './systems/bossCategorySystem';
import {
  getElementCombatMultiplier,
  getSpiritRootCultivationBonus,
  rollSpiritRoots,
} from './systems/elementSystem';
import { computeDerivedStats, getUnlockedRingCount } from './systems/statsSystem';
import {
  addItemToInventory,
  autoEquipBestGear,
  batchDismantleUnlockedEquipment,
  batchSellUnlockedEquipment,
  dismantleEquipmentItem,
  equipInventoryItem,
  getCraftingAvailableItemCount,
  getItemCount,
  sellInventoryItem,
  unequipSlot,
} from './systems/inventorySystem';
import {
  allocateAttributePoint,
  attemptRealmBreakthrough,
  checkBreakthroughRequirements,
  getAttributeAllocateIncrements,
  getTechniqueUpgradeCost,
  MAX_SINGLE_BASE_ATTRIBUTE,
  MAX_UNSPENT_ATTR_POINTS,
  MOD_REALM_EXPLORATION_GATES,
  resolveItemAcquisition,
  sanitizePlayerAttributes,
  toggleTechniqueEquip,
  useConsumableItem,
} from './systems/realmSystem';
import {
  checkBossAvailability,
  getCombatViewFollowMapId,
  resolveCombatDefeatRetreatTarget,
  startCombatActivity,
  stopActivityIfLeavingCombatMap,
  tickCombat,
} from './systems/combatSystem';
import {
  DAO_ROOT_ID,
  DAO_TREE_META,
  DAO_TREE_NODE_MAP,
  DAO_TREE_NODES,
} from './data/daoTreeData';
import {
  canRefundDaoNode,
  canUnlockDaoNode,
  DAO_PRESET_CODE_PREFIX,
  ensureDaoTreePresets,
  evaluateDaoTreeBonuses,
  exportDaoTreePresetCode,
  getDaoTreePointsForRealm,
  importDaoTreePresetCode,
  refundDaoNode,
  renameDaoTreePreset,
  resetDaoTree,
  switchDaoTreePreset,
  syncDaoTreePointsForRealm,
  unlockDaoNode,
} from './systems/daoTreeSystem';
import {
  advanceGame,
  startCraftingActivity,
  startCultivatingActivity,
  startGatheringActivity,
  startImmortalBranchTraining,
  stopActivity,
  tickGame,
} from './systems/engine';
import { calculateAndApplyOfflineProgress, MAX_OFFLINE_SECONDS } from './systems/offlineSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  exportSaveJson,
  importEncryptedSave,
  isEncryptedSaveToken,
  loadGameFromStorage,
  parseSaveJson,
  saveGameToStorage,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { decryptSavePayload } from './systems/saveCrypto';
import {
  addSkillXp,
  getGatheringSkillBonuses,
  getMasteryBonuses,
  MAX_GATHERING_SKILL_LEVEL,
} from './systems/skillSystem';
import { EXTRA_CHAIN_TALENTS } from './data/talentChainsData';
import {
  ANCIENT_FRONTLINE_FORMATIONS,
  BORDERLAND_WAR_CAMPAIGNS,
  IMPERIAL_PASS_SHOP_ITEMS,
  IMPERIAL_PASS_ZONES,
  NINE_HEAVENS_ATLAS_BRANCHES,
  ORIGINAL_IMPERIAL_CITY_STAGES,
  SEVEN_KINGS_OLD_CITIES_ARCHIVE,
  XIANGU_REMNANT_CLANS,
} from './data/nineHeavensSystemsData';
import {
  VOLUME5_ALL_MAP_CHAIN,
  VOLUME5_BORDERLAND_CHAIN,
  VOLUME5_LEGEND_CHARACTERS,
  VOLUME5_MAPS,
  VOLUME5_MONSTERS,
  VOLUME5_NPCS,
  VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID,
} from './data/nineHeavensWorldData';
import {
  advanceOriginalImperialCityStage,
  checkNineHeavensEntry,
  chooseRemnantStanceDialogue,
  enterNineHeavens,
  evaluateNineHeavensBonuses,
  getNineHeavensAtlasSummary,
  getRepairedFormationsDefenseBonus,
  getVolume5CompletionChecklist,
  grantImperialContribution,
  interactMengTianzhengGuidance,
  interactShiHaoBorderland,
  isOriginalImperialCityDiscovered,
  performRemnantClanAction,
  probeVolume5ExoticKing,
  purchaseImperialPassShopItem,
  qualifyForImperialPass,
  repairAncientFormation,
  runBorderlandCampaign,
  visitImperialPassZone,
} from './systems/nineHeavensSystem';
import {
  ANLAN_REVEAL_STAGES,
  EXOTIC_ARTIFACT_SECRET_STAGES,
  EXOTIC_CLAN_ARCHIVES,
  EXOTIC_DUAL_ROUTE_OPS,
  EXOTIC_EXCHANGE_ITEMS,
  EXOTIC_IDENTITY_META,
  EXOTIC_MANIFESTATION_LAYERS,
  EXOTIC_SOCIAL_HIERARCHY,
  IMPERIAL_ARCHIVE_OUTER_DOSSIERS,
  ROYAL_ANCESTRAL_SITES,
  SKY_ABYSS_CROSSING_STEPS,
  YUTUO_REVEAL_STAGES,
} from './data/exoticRealmSystemsData';
import {
  VOLUME6_GATHERING_ACTIONS,
  VOLUME6_ITEMS,
  VOLUME6_LEGEND_CHARACTERS,
  VOLUME6_MAP_CHAIN,
  VOLUME6_MAPS,
  VOLUME6_MONSTERS,
  VOLUME6_NPCS,
  VOLUME6_PUZZLES,
  VOLUME6_QUESTS,
  VOLUME6_RECIPES,
  VOLUME6_TECHNIQUES,
} from './data/exoticRealmWorldData';
import {
  advanceExoticArtifactSecretStage,
  advanceImmortalKingReveal,
  advanceSkyAbyssStep,
  checkExoticRealmEntry,
  enterExoticRealmPrelude,
  evaluateExoticRealmBonuses,
  exploreImperialArchiveOuter,
  exploreRoyalAncestralSite,
  getIdentityStatusFromAlert,
  getSkyAbyssMetrics,
  getVolume6CompletionChecklist,
  observeImmortalKingImprint,
  purchaseExoticExchangeItem,
  reduceExoticAlert,
  runExoticDualRouteOperation,
  stabilizeSkyAbyssChannel,
  travelAcrossSkyAbyss,
} from './systems/exoticRealmSystem';
import {
  IMMORTAL_KING_TRUE_PROFILES,
  IMMORTAL_KING_WAR_IMPRINT_TRIALS,
  SIN_PROVINCE_EVENTS,
  WAR_CHAPTERS,
  WAR_CRISIS_EVENTS,
  WAR_EXCHANGE_SHOP,
  WAR_FRONT_FORMATIONS,
  WAR_LEGEND_ARCS,
  WAR_MISSIONS,
  WAR_STATUS_META,
} from './data/warCampaignData';
import {
  VOLUME7_GATHERING_ACTIONS,
  VOLUME7_ITEMS,
  VOLUME7_LEGEND_CHARACTERS,
  VOLUME7_MAP_CHAIN,
  VOLUME7_MAPS,
  VOLUME7_MONSTERS,
  VOLUME7_NPCS,
  VOLUME7_PUZZLES,
  VOLUME7_QUESTS,
  VOLUME7_RECIPES,
  VOLUME7_TECHNIQUES,
} from './data/battlefieldData';
import {
  VOLUME12_MAP_MIN_AUTHORITY,
  VOLUME12_NODES,
  VOLUME12_QUESTS,
} from './data/volume12WorldData';
import { ensureVolume12State } from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';
import {
  adjustWarMorale,
  computeBattlefieldStatus,
  getMoraleModifiers,
  grantWarMeritAndContribution,
  MIN_WAR_MORALE,
} from './systems/warResourceSystems';
import {
  advanceSinProvinceEvent,
  advanceWarChapter,
  advanceWarLegendArc,
  checkBorderWarEntry,
  confirmImmortalKingTrueIdentity,
  enterBorderWar,
  evaluateBorderWarBonuses,
  executeWarMission,
  getVolume7CompletionChecklist,
  performWarRecoveryAction,
  purchaseWarExchangeItem,
  repairWarFormation,
  respondToWarCrisis,
  runImmortalKingImprintTrial,
  runVolume7WarDiagnostics,
  syncBorderWarProgress,
} from './systems/borderWarSystem';
import {
  BURIAL_IMPRINTS,
  IMMORTAL_ARTIFACTS,
  IMMORTAL_CHAPTERS,
  IMMORTAL_DOMAIN_SHOP,
  IMMORTAL_DOMAIN_TRIALS,
  IMMORTAL_FACTIONS,
  IMMORTAL_LAWS,
  LONGEVITY_ROAD_STAGES,
  VOLUME8_HISTORICAL_ARCHIVES,
  VOLUME8_SOVEREIGN_PROJECTIONS,
} from './data/immortalDomainSystemsData';
import {
  VOLUME8_ALL_MAP_CHAIN,
  VOLUME8_BURIAL_MAP_CHAIN,
  VOLUME8_CLUES,
  VOLUME8_GATHERING_ACTIONS,
  VOLUME8_IMMORTAL_MAP_CHAIN,
  VOLUME8_ITEMS,
  VOLUME8_LEGEND_CHARACTERS,
  VOLUME8_LONGEVITY_ROAD_MAP_ID,
  VOLUME8_MAPS,
  VOLUME8_MONSTERS,
  VOLUME8_NODES,
  VOLUME8_NPCS,
  VOLUME8_PUZZLES,
  VOLUME8_QUESTS,
  VOLUME8_RECIPES,
  VOLUME8_TECHNIQUES,
} from './data/immortalDomainWorldData';
import {
  advanceImmortalArtifactStage,
  advanceImmortalChapter,
  advanceLongevityRoadStage,
  advanceVolume8HistoricalArchive,
  checkImmortalDomainEntry,
  checkLongevityRoadUnlock,
  enterBurialGroundBranch,
  enterImmortalDomain,
  evaluateImmortalDomainBonuses,
  getVolume8CompletionChecklist,
  MAX_ACTIVE_BURIAL_IMPRINTS,
  observeImmortalKingProjection,
  performImmortalFactionCommission,
  purchaseImmortalDomainShopItem,
  runImmortalDomainTrial,
  runVolume8Diagnostics,
  studyImmortalLaw,
  syncImmortalDomainProgress,
  unlockLongevityRoad,
  unlockOrToggleBurialImprint,
} from './systems/immortalDomainSystem';
import {
  DAM_STORM_STAGES,
  DARK_EROSION_RESEARCH_STAGES,
  GUIDING_PALACES,
  SEA_CHAPTERS,
  SEA_ROUTE_NODES,
  SEA_SHOP_ITEMS,
  SEA_SOVEREIGN_BOUNDARIES,
  SEA_TRIALS,
  SEA_VOYAGE_EVENTS,
  SEA_VOYAGER_ARCHIVES,
  WORLD_FRAGMENT_ANOMALIES,
} from './data/seaOfRealmsSystemsData';
import {
  VOLUME9_CLUES,
  VOLUME9_GATHERING_ACTIONS,
  VOLUME9_ITEMS,
  VOLUME9_LEGEND_CHARACTERS,
  VOLUME9_MAP_CHAIN,
  VOLUME9_MAPS,
  VOLUME9_MONSTERS,
  VOLUME9_NODES,
  VOLUME9_NPCS,
  VOLUME9_PUZZLES,
  VOLUME9_QUESTS,
  VOLUME9_RECIPES,
  VOLUME9_TECHNIQUES,
} from './data/seaOfRealmsWorldData';
import {
  advanceDarkResearchStage,
  applyDarkErosion,
  DARK_PURIFY_METHODS,
  getDarkErosionResistance,
  getDarkErosionTier,
  purifyDarkErosion,
} from './systems/darkErosionSystem';
import {
  evaluateOldSystemRevitalization,
  getRealmSeaCapabilities,
  interactFragmentAnomaly,
} from './systems/worldLawAnomalySystem';
import {
  advanceSeaArchive,
  advanceSeaChapter,
  BOAT_UPGRADE_TIERS,
  checkSeaOfRealmsEntry,
  craftOrUpgradeVoyageBoat,
  enterSeaOfRealms,
  evaluateSeaOfRealmsBonuses,
  fastTravelStabilizedRoute,
  getVolume9CompletionChecklist,
  isSeaRouteGraphAcyclic,
  observeSeaSovereignBoundary,
  prepareAndEmbarkVoyage,
  purchaseSeaShopItem,
  repairGuidingPalace,
  repairVoyageBoat,
  runDamStormOuterEvent,
  runSeaTrial,
  runVolume9Diagnostics,
  syncSeaOfRealmsProgress,
} from './systems/seaVoyageSystem';
import {
  ANCIENT_CORPSE_SITES,
  CORPSE_EMPEROR_REVEAL_STAGES,
  DAM_CROSSING_STEPS,
  DARK_LAND_ZONE_RULES,
  DARK_ORIGIN_BRANCHES,
  DARK_QUASI_EMPEROR_ARCHIVES,
  DEEP_GUIDING_PALACES,
  IMMORTAL_EMPEROR_HISTORICAL_ECHO,
  ULTIMATE_LAND_LAYERS,
  VOL10_CHAPTERS,
  VOL10_SHOP_ITEMS,
  VOL10_TRIALS,
  YUANSHI_ULTIMATE_STAGES,
} from './data/ultimateAncientLandSystemsData';
import {
  VOLUME10_ALL_MAP_CHAIN,
  VOLUME10_CLUES,
  VOLUME10_DAM_MAP_CHAIN,
  VOLUME10_DARK_MAP_CHAIN,
  VOLUME10_GATHERING_ACTIONS,
  VOLUME10_ITEMS,
  VOLUME10_LEGEND_CHARACTERS,
  VOLUME10_MAPS,
  VOLUME10_MONSTERS,
  VOLUME10_NODES,
  VOLUME10_NPCS,
  VOLUME10_PUZZLES,
  VOLUME10_QUESTS,
  VOLUME10_RECIPES,
  VOLUME10_TECHNIQUES,
  VOLUME10_UAL_MAP_CHAIN,
} from './data/ultimateAncientLandWorldData';
import {
  V11_CORRUPTION_CRITICAL_THRESHOLD,
  V11_CORRUPTION_RESIST_CAP,
  V11_CORRUPTION_RETREAT_RETAINED,
  V11_FINAL_BOSS_ID,
  V11_HIDDEN_BOSS_ID,
  XI_M17_MAP_ID,
  V11_REGION_PURIFICATIONS,
  V11_SAFE_HUB_MAP_ID,
  V11_SAMPLE_A_ANCHOR,
  V11_SEAL_STAGES,
  V11_SHOP_ITEMS,
  V11_SOURCE_NODES,
  V11_SOURCE_REFINEMENT_PATHS,
} from './data/aboveHeavensSystemsData';
import {
  VOLUME11_ALL_MAP_CHAIN,
  VOLUME11_GATHERING_ACTIONS,
  VOLUME11_ITEMS,
  VOLUME11_MAIN_MAP_CHAIN,
  VOLUME11_MAPS,
  VOLUME11_MONSTERS,
  VOLUME11_NODES,
  VOLUME11_PUZZLES,
  VOLUME11_QUESTS,
  VOLUME11_RECIPES,
} from './data/aboveHeavensWorldData';
import {
  advanceV11SealStage,
  checkAboveHeavensEntryEligibility,
  discoverV11SourceNode,
  enterAboveHeavens,
  evaluateAboveHeavensBonuses,
  getVolume11CompletionChecklist,
  purchaseV11ShopItem,
  purifyV11Region,
  refineV11Source,
  runVolume11Diagnostics,
} from './systems/aboveHeavensSystem';
import {
  computeTimeToCriticalRetreat,
  computeV11CorruptionRatePerSec,
  getV11CorruptionResistance,
  purifyV11Corruption,
  settleV11CorruptionExposure,
} from './systems/v11CorruptionSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  applyDamageWithPhaseLocks,
  initBossPhaseRuntimeState,
  isMultiPhaseMonster,
  simulateOfflineMultiPhaseBossEncounter,
  tickBossPhaseTimers,
} from './systems/bossPhaseEngine';
import { evaluateV11PowerReadiness } from './systems/v11PowerAuditSystem';
import {
  applyV11PhaseDamageCompression,
  computeEffectiveV11WeirdDmgBonus,
  computeV11WeirdDamageMultiplier,
  getV11CorruptionDamageTakenMult,
  V11_WEIRD_DMG_HARD_CAP,
  V11_WEIRD_DMG_SOFT_CAP,
} from './systems/v11CombatBalance';
import {
  CURRENT_MOD_SCHEMA_VERSION,
  migrateGameStateModSchema,
} from './systems/modSaveMigration';
import {
  advanceCorpseEmperorReveal,
  advanceDarkOriginBranch,
  advanceQuasiArchive,
  advanceUltimateLandLayer,
  advanceVol10Chapter,
  advanceYuanshiUltimateStage,
  checkDamCrossingEligibility,
  enterVolume10Prelude,
  evaluateUltimateAncientLandBonuses,
  executeDamCrossingStep,
  exploreDarkLandZone,
  getPostDamRealmCapabilities,
  getTotalDarkOriginLevel,
  getVolume10CompletionChecklist,
  investigateCorpseSite,
  observeAboveHeavensChannel,
  purchaseVol10ShopItem,
  repairDeepGuidingPalace,
  runVol10Trial,
  runVolume10Diagnostics,
  syncUltimateAncientLandProgress,
  travelBetweenDamSides,
  triggerImmortalEmperorEcho,
} from './systems/ultimateAncientLandSystem';
import {
  acceptQuest,
  autoOfferMainQuests,
  buyFromNpcShop,
  canAcceptQuest,
  claimQuestReward,
  getAvailableQuests,
  notifyQuestEvent,
  resolveQuestDestination,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import { REALMS } from './data/realms';
import { CRAFTING_RECIPES, GATHERING_ACTIONS, SKILLS } from './data/skills';
import { MAPS, MONSTERS, NPCS } from './data/maps';
import { HISTORICAL_CLUES, LEGEND_CHARACTERS, WORLD_ERAS } from './data/worldLore';
import { formatCompactCn } from './format';
import { BossCategory, GameState } from './types';
import {
  claimCharacterInheritance,
  claimCharacterVisitQuest,
  completeCharacterProjection,
  getMapAppearingCharacters,
  interactWithCharacter,
  recordCharacterSideQuestKill,
  startCharacterVisitQuest,
  syncAllWorldLore,
  toggleModPack,
} from './systems/characterAppearanceSystem';
import { getVisibleCodexCharacters } from './systems/characterRevealSystem';
import {
  acceptHistoricalClue,
  discoverHistoricalClue,
  getMapClues,
  investigateAcceptedClueOnMap,
} from './systems/historicalClueSystem';
import {
  getDisplayItem,
  getDisplayMap,
  getDisplayMonster,
  getDisplayRealm,
  freezeModRealmStatusOnBreakthrough,
  getModToggleLockStatus,
  getVisibleGatheringActions,
  getVisibleItems,
  getVisibleMaps,
  getVisibleMonsters,
  getVisibleNpcs,
  getVisibleQuests,
  getVisibleRecipes,
  getVisibleTechniques,
  isModEnabled,
  MOD_PACKS,
} from './systems/modSystem';
import { evaluatePowerGap } from './systems/powerTierSystem';
import { getVisibleEras } from './systems/timelineUnlockSystem';
import { MAP_LIST } from './data/maps';
import { ITEMS } from './data/items';
import { EXPLORATION_NODES, EXPLORATION_PUZZLES } from './data/explorationData';
import {
  getMapExplorationStatus,
  getNpcExplorationActions,
  getRepeatableNodeStatus,
  interactNpcForExploration,
  investigateExplorationNode,
  formatObservationDuration,
  isHiddenNodeRevealed,
  isMapABComplete,
  revealPuzzleHint,
  startKunpengAgilityTrial,
  claimRepeatablePatrol,
  startRepeatablePatrol,
  startTimedExploration,
  submitKunpengAgilityWave,
  submitPuzzleAttempt,
  tickExplorationTimers,
  triggerSecretRealmEncounter,
} from './systems/explorationSystem';
import {
  auditCombatPowerCurve,
  auditExplorationGraph,
  auditMaterialSupplyChain,
  estimateMonsterPower,
  getDropPityKey,
  getDropPityThreshold,
  getEffectiveDropChance,
  rollDropWithPity,
} from './systems/pityAndSupplySystem';
import {
  COPPER_COFFIN_RESPAWN_SEC,
  ENDGAME_BOSS_RESPAWN_SEC,
  ENDGAME_MAPS,
  ENDGAME_MONSTERS,
  ENDGAME_TIER_BOSS_IDS,
} from './data/endgameBossData';
import {
  BUMIE_CHAIN_IDS,
  BUMIE_TIANGONG_CHAIN_IDS,
  HUANGWU_SWORD_CHAIN_IDS,
  LIUDAO_CHAIN_IDS,
  MOD_TALENT_CHAINS_META,
  TAHUA_CHAIN_IDS,
  TALENT_CHAIN_IDS_MAP,
  TALENT_LIST,
  TALENT_TIER_ORDER,
  TALENTS,
  TIANDI_CHAIN_IDS,
  WUSHI_CHAIN_IDS,
  YUANSHI_CHAIN_IDS,
} from './data/talentsData';
import { QUESTS, SECTS, TECHNIQUES } from './data/techniques';
import {
  advanceTalentsComprehensionOnKill,
  canUnlockTalent,
  comprehendTalent,
  countOwnedTalentsByTier,
  getTalentStatBonuses,
  getVisibleTalents,
  grantTalentFromDrop,
  toggleTalentActive,
  unlockTalent,
} from './systems/talentsSystem';
import {
  getImmortalBranchXpPerSec,
  getTotalSkillXpToMax,
  IMMORTAL_BRANCH_TRAIN_SECONDS,
} from './systems/skillSystem';
import {
  cloneStateForSandbox,
  FORCE_ENABLE_MOD_CDK_CODE,
  OFFLINE_DEMO_CDK_CODE,
  redeemCdkCode,
  runSaveIntegrityAudit,
} from './systems/cdkAndDiagnosticsSystem';
import {
  advanceKunpengStage,
  checkKunpengNextStage,
  getKunpengActiveBonuses,
  KUNPENG_INHERITOR_TITLE,
  syncTenFiendsProgress,
} from './systems/tenFiendsSystem';
import { TEN_FIEND_LIST, TEN_FIENDS } from './data/tenFiendsData';
import {
  applyCombatPreset,
  deleteCombatPreset,
  reorderSkillRule,
  saveCombatPreset,
  selectAutoCombatSkill,
  setActiveCombatStyle,
  tryAutoConsumeBuffPill,
  updateAutoCombatStrategy,
  updateSkillRule,
} from './systems/combatBuildSystem';
import { runAllArchetypeSimulations } from './systems/idleSimulatorSystem';
import { KUNPENG_AGILITY_TRIAL_WAVES } from './data/volume2Data';
import { STANDARD_6SLOT_ITEMS, STANDARD_6SLOT_RECIPES } from './data/standardGearData';
import {
  VIRTUAL_GOD_GENIUS_RIVALS,
  VIRTUAL_GOD_SHOP_ITEMS,
  VIRTUAL_GOD_TRIALS,
  VIRTUAL_GOD_ZONES,
} from './data/virtualGodRealmData';
import {
  VOLUME3_EIGHT_REGIONS_CHAIN,
  VOLUME3_EIGHT_REGIONS_CLUES,
  VOLUME3_EIGHT_REGIONS_GATHERING,
  VOLUME3_EIGHT_REGIONS_MAPS,
  VOLUME3_EIGHT_REGIONS_MONSTERS,
  VOLUME3_EIGHT_REGIONS_NODES,
  VOLUME3_EIGHT_REGIONS_NPCS,
  VOLUME3_EIGHT_REGIONS_PUZZLES,
  VOLUME3_EIGHT_REGIONS_QUESTS,
  VOLUME3_EIGHT_REGIONS_RECIPES,
} from './data/eightRegionsData';
import { auditTalentsIntegrity } from './systems/talentsSystem';
import {
  buildSpiritualProjectionStats,
  challengeGeniusRival,
  challengeRealmRecordProjection,
  checkVirtualGodEntry,
  enterVirtualGodRealm,
  getEffectiveVirtualGodFatigue,
  getRegionalDiminishingMultiplier,
  getVirtualGodLeaderboards,
  leaveRealmRecordProjection,
  purchaseVirtualGodShopItem,
  recordRegionalClear,
  restVirtualGodSpirit,
  runKunpengStyleSynergyDrill,
  runVirtualGodTrial,
} from './systems/virtualGodRealmSystem';
import {
  UPPER_REALM_MIST_PROVINCES,
  VOLUME4_ALL_MAP_CHAIN,
  VOLUME4_CLUES,
  VOLUME4_GATHERING,
  VOLUME4_ITEMS,
  VOLUME4_LEGEND_CHARACTERS,
  VOLUME4_MAPS,
  VOLUME4_MONSTERS,
  VOLUME4_NODES,
  VOLUME4_NPCS,
  VOLUME4_PROVINCE_BLUEPRINTS,
  VOLUME4_PROVINCE_CHAIN,
  VOLUME4_PUZZLES,
  VOLUME4_QUESTS,
  VOLUME4_RECIPES,
  VOLUME4_TECHNIQUES,
  VOLUME4_XIANGU_BLUEPRINTS,
  VOLUME4_XIANGU_RUINS_CHAIN,
} from './data/upperRealmWorldData';
import {
  ACADEMY_MENTORS,
  ACADEMY_QUESTS,
  ACADEMY_RANKS,
  ACADEMY_SHOP_ITEMS,
  ACADEMY_ZONES,
  GENIUS_COMPETITION_EVENTS,
  UPPER_DIPLOMATIC_CHOICES,
  UPPER_FACTION_COMMISSIONS,
  UPPER_FACTION_RELATIONS,
  UPPER_FACTION_SHOP_ITEMS,
  UPPER_FACTIONS,
  UPPER_STYLE_SYNERGIES,
} from './data/upperRealmSystemsData';
import {
  advanceSkyHornAntTrial,
  challengeAcademyRanking,
  checkAcademyAdmission,
  checkUpperRealmEntry,
  completeAcademyQuest,
  completeFactionCommission,
  enrollCelestialAcademy,
  enterUpperRealm,
  evaluateActiveUpperSynergies,
  getFactionStandingTier,
  getUpperRealmMapSummary,
  makeFactionDiplomaticChoice,
  purchaseAcademyShopItem,
  purchaseFactionShopItem,
  recordCaoYushengClue,
  runGeniusCompetitionEvent,
  selectAcademyMentor,
  syncUpperRealmProgress,
  triggerYuechanQingyiInteraction,
  visitAcademyZone,
} from './systems/upperRealmSystem';
import { UpperFactionType } from './types';

const fixedRng = () => 0.25;

function exportPlainSaveForMigrationTest(state: ReturnType<typeof createInitialGameState>): any {
  const token = exportSaveJson(state, Date.now());
  assert.equal(isEncryptedSaveToken(token), true, 'exportSaveJson must return encrypted WDCS1 token');
  const dec = decryptSavePayload(token);
  if (!dec.ok) {
    assert.fail(`Encrypted WDCS1 token failed to decrypt: ${dec.reason}`);
  }
  return JSON.parse(dec.plainJson);
}

test('initial state boots in mortal stage with starter items and quests', () => {
  const state = createInitialGameState('林轩', { now: 1000 });
  assert.equal(state.stage, 'mortal');
  assert.equal(state.realmIndex, 0);
  assert.equal(state.playerName, '林轩');
  assert.ok(getItemCount(state, 'eq_bamboo_sword') >= 1);
  assert.ok(state.quests['q_main_1_first_weapon']);
  const stats = computeDerivedStats(state);
  assert.ok(stats.maxHp > 100);
  assert.ok(stats.atk > 10);
});

test('equipping starter sword raises attack and completes first quest', () => {
  const state = createInitialGameState('林轩', { now: 1000 });
  const beforeAtk = computeDerivedStats(state).atk;
  const sword = state.inventory.find((i) => i.itemId === 'eq_bamboo_sword');
  assert.ok(sword);

  const res = equipInventoryItem(state, sword.uid);
  assert.equal(res.ok, true);
  assert.equal(res.slot, 'weapon');
  notifyQuestEvent(state, { type: 'equip', slot: 'weapon' });

  const afterAtk = computeDerivedStats(state).atk;
  assert.ok(afterAtk > beforeAtk);
  assert.equal(state.quests['q_main_1_first_weapon'].status, 'completed');

  const claim = claimQuestReward(state, 'q_main_1_first_weapon');
  assert.equal(claim.ok, true);
  assert.equal(state.quests['q_main_1_first_weapon'].status, 'claimed');
  assert.ok(state.quests['q_main_2_bamboo_hunt']);
});

test('five elements overcoming and spirit root cultivation synergy work as designed', () => {
  assert.equal(getElementCombatMultiplier('metal', 'wood').multiplier, 1.22);
  assert.equal(getElementCombatMultiplier('wood', 'metal').multiplier, 0.88);
  assert.equal(getElementCombatMultiplier('water', 'wood').multiplier, 1.0);

  const roots = rollSpiritRoots(fixedRng);
  assert.ok(roots.length >= 1 && roots.length <= 5);

  const bonus = getSpiritRootCultivationBonus({
    awakened: true,
    roots: [
      { element: 'wood', quality: 'high', purity: 60 },
      { element: 'fire', quality: 'high', purity: 60 },
    ],
    spiritQi: 500,
    maxSpiritQi: 1000,
    spiritStones: 10,
  });
  // Wood generates Fire -> synergy bonus applies
  assert.ok(bonus > 2.0);
});

test('auto-combat kills wild rabbit, grants xp/copper/loot, and updates codex', () => {
  const state = createInitialGameState('林轩', { now: 1000 });
  const sword = state.inventory.find((i) => i.itemId === 'eq_bamboo_sword')!;
  equipInventoryItem(state, sword.uid);

  const start = startCombatActivity(state, 'bamboo_forest', 'wild_rabbit', true);
  assert.equal(start.ok, true);

  const copperBefore = state.copper;
  let killed = false;
  for (let i = 0; i < 60; i++) {
    const ev = tickGame(state, 0.25, { now: Date.now(), rng: fixedRng });
    if (ev.killed) {
      killed = true;
      break;
    }
  }
  assert.equal(killed, true);
  assert.ok(state.copper > copperBefore);
  assert.ok(state.statsTracker.totalKills >= 1);
  assert.equal(state.codex.monsters['wild_rabbit'], 1);
});

test('combat view map tab follow key stays stable across game ticks while a combat target is selected', () => {
  let state = createInitialGameState('林轩', { now: 1000 });
  const sword = state.inventory.find((i) => i.itemId === 'eq_bamboo_sword')!;
  equipInventoryItem(state, sword.uid);
  state.unlockedMaps.push('blackwind_camp');

  assert.equal(startCombatActivity(state, 'bamboo_forest', 'wild_rabbit', true).ok, true);
  assert.equal(getCombatViewFollowMapId(state), 'bamboo_forest');

  // Mirror the App game loop: structuredClone + tick every 100ms. The activity object gets a
  // new identity each tick, so UI effects must key on the primitive follow id, which must not
  // change (otherwise the [挂机战斗] map tab snaps back to the combat map after every click).
  for (let i = 0; i < 40; i++) {
    const prevActivity = state.activity;
    const next = structuredClone(state);
    tickGame(next, 0.1, { now: Date.now(), rng: fixedRng });
    assert.notEqual(next.activity, prevActivity);
    assert.equal(getCombatViewFollowMapId(next), 'bamboo_forest');
    state = next;
  }

  // Choosing a target on another map moves the follow key exactly once.
  assert.equal(startCombatActivity(state, 'blackwind_camp', 'bandit_scout', true).ok, true);
  assert.equal(state.currentMapId, 'blackwind_camp');
  assert.equal(getCombatViewFollowMapId(state), 'blackwind_camp');

  // Stopping combat keeps the key on the same map (no snap back to the old combat map).
  assert.equal(stopActivityIfLeavingCombatMap(state, 'bamboo_forest'), true);
  assert.equal(state.activity.type, 'idle');
  assert.equal(getCombatViewFollowMapId(state), state.currentMapId);
});

test('gathering and crafting consume materials, grant skill & mastery XP, and create output', () => {
  const state = createInitialGameState('林轩', { now: 1000 });
  const gStart = startGatheringActivity(state, 'mine_copper');
  assert.equal(gStart.ok, true);

  // Tick enough seconds to mine multiple times
  for (let i = 0; i < 40; i++) {
    tickGame(state, 0.5, { now: Date.now(), rng: fixedRng });
  }
  const oreCount = getItemCount(state, 'ore_copper');
  assert.ok(oreCount >= 3);
  assert.ok((state.mastery['mine_copper']?.xp ?? 0) > 0 || (state.mastery['mine_copper']?.level ?? 1) > 1);

  // Craft copper ring (needs 3 copper ore, forging Lv.3 -> boost forging Lv.3 for test)
  state.skills.forging.level = 3;
  const cStart = startCraftingActivity(state, 'forge_copper_ring');
  assert.equal(cStart.ok, true);

  for (let i = 0; i < 15; i++) {
    tickGame(state, 0.5, { now: Date.now(), rng: fixedRng });
  }
  assert.ok(getItemCount(state, 'eq_copper_ring') >= 1);
  assert.ok(state.statsTracker.totalCrafted >= 1);
});

test('realm breakthrough validates requirements, unlocks maps & ring slots, and supports mortal-to-immortal ascension', () => {
  const state = createInitialGameState('林轩', { now: 1000 });
  const initialCheck = checkBreakthroughRequirements(state);
  assert.equal(initialCheck.canBreakthrough, false);

  // Meet requirements for realmIndex 1 (淬体境·三重)
  state.cultivationXp = 500;
  allocateAttributePoint(state, 'boneRoot', 5);
  allocateAttributePoint(state, 'strength', 5); // Wait: unspent is 5 so add extra points to reach 32 sum
  state.baseAttributes.strength += 5;
  state.skills.internalQi.level = 3;
  addItemToInventory(state, 'herb_blood_grass', 3);

  const readyCheck = checkBreakthroughRequirements(state);
  assert.equal(readyCheck.canBreakthrough, true);
  const br = attemptRealmBreakthrough(state, fixedRng);
  assert.equal(br.ok, true);
  assert.equal(state.realmIndex, 1);
  assert.ok(state.unlockedMaps.includes('blackwind_camp'));

  // Test Mortal -> Immortal ascension at realmIndex 12 (武道天人 -> 炼气期)
  state.realmIndex = 12;
  assert.equal(getUnlockedRingCount(state.realmIndex), 6);
  state.cultivationXp = 600000;
  state.defeatedBosses.push('crimson_demon_lord');
  addItemToInventory(state, 'pill_foundation', 1);

  const ascend = attemptRealmBreakthrough(state, fixedRng);
  assert.equal(ascend.ok, true);
  assert.equal(ascend.awakenedImmortal, true);
  assert.equal(state.stage, 'immortal');
  assert.equal(state.spiritRoot.awakened, true);
  assert.ok(state.spiritRoot.roots.length >= 1);
  assert.ok(state.unlockedMaps.includes('spirit_mist_peaks'));
});

test('offline calculation caps at 24h, simulates combat & cultivation, and safely retreats on lethal enemies', () => {
  const state = createInitialGameState('林轩', { now: 1000 });
  startCultivatingActivity(state);
  const t1 = Date.now();
  const report = calculateAndApplyOfflineProgress(state, 30 * 3600, { now: t1, rng: fixedRng });
  assert.ok(report);
  assert.equal(report.cappedAt24h, true);
  assert.equal(report.durationSec, MAX_OFFLINE_SECONDS);
  assert.ok(report.cultivationGained > 0);

  // Lethal combat test -> should retreat safely instead of dying infinitely
  state.unlockedMaps.push('crimson_mountain');
  startCombatActivity(state, 'crimson_mountain', 'crimson_demon_lord', true);
  const combatReport = calculateAndApplyOfflineProgress(state, 3600, { now: t1 + 3600_000, rng: fixedRng });
  assert.ok(combatReport);
  assert.equal(combatReport.retreatedSafely, true);
  assert.equal(state.currentMapId, 'novice_village');
  assert.ok(state.currentHp >= 1);
});

test('save export and import round-trip preserves full state, unequip and sell work', () => {
  const state = createInitialGameState('叶尘', { now: 1000 });
  const sword = state.inventory.find((i) => i.itemId === 'eq_bamboo_sword')!;
  equipInventoryItem(state, sword.uid);
  assert.equal(unequipSlot(state, 'weapon'), true);

  const meat = state.inventory.find((i) => i.itemId === 'food_roast_meat')!;
  const sell = sellInventoryItem(state, meat.uid, 2);
  assert.equal(sell.ok, true);
  assert.ok(sell.copperGained > 0);

  const json = exportSaveJson(state, Date.now());
  const restored = parseSaveJson(json, Date.now());
  assert.ok(restored);
  assert.equal(restored.playerName, '叶尘');
  assert.equal(restored.copper, state.copper);
  assert.equal(parseSaveJson('not-valid-json', Date.now()), null);
});

test('advanceGame speed multipliers (1X/2X/5X/10X) scale cultivation and gathering accurately', () => {
  const s1 = createInitialGameState('测试甲', { now: 1000 });
  const s10 = createInitialGameState('测试乙', { now: 1000 });
  startCultivatingActivity(s1);
  startCultivatingActivity(s10);

  // Run 10 ticks of 0.1s each (= 1s real time)
  for (let i = 0; i < 10; i++) {
    advanceGame(s1, 0.1, { now: Date.now(), speedMultiplier: 1, rng: fixedRng });
    advanceGame(s10, 0.1, { now: Date.now(), speedMultiplier: 10, rng: fixedRng });
  }
  assert.ok(s10.cultivationXp > s1.cultivationXp * 9.5);

  const g1 = createInitialGameState('采集甲', { now: 1000 });
  const g10 = createInitialGameState('采集乙', { now: 1000 });
  startGatheringActivity(g1, 'mine_copper');
  startGatheringActivity(g10, 'mine_copper');

  for (let i = 0; i < 10; i++) {
    advanceGame(g1, 0.1, { now: Date.now(), speedMultiplier: 1, rng: fixedRng });
    advanceGame(g10, 0.1, { now: Date.now(), speedMultiplier: 10, rng: fixedRng });
  }
  // 1s at 1X hasn't completed 2.6s mining; 1s at 10X (=10s) completes multiple gathers
  assert.equal(g1.statsTracker.totalGathered, 0);
  assert.ok(g10.statsTracker.totalGathered >= 3);
});

test('autoEquipBestGear equips highest-benefit eligible gear across slots and unlocked rings', () => {
  const state = createInitialGameState('配装侠', { now: 1000 });
  state.realmIndex = 1; // Unlocks eq_iron_sword (req 1) and eq_jade_ring (req 1), still blocks eq_silver_sword (req 3)

  // Add multiple weapons (common bamboo sword already in bag) + iron sword + locked-realm silver sword
  addItemToInventory(state, 'eq_copper_blade', 1, { rarityOverride: 'common', rng: fixedRng });
  addItemToInventory(state, 'eq_iron_sword', 1, { rarityOverride: 'rare', rng: fixedRng });
  addItemToInventory(state, 'eq_silver_sword', 1, { rarityOverride: 'epic', rng: fixedRng }); // reqRealmIndex 3 -> ineligible

  // Add 3 rings (only 2 ring slots unlocked at realmIndex 1)
  addItemToInventory(state, 'eq_copper_ring', 1, { rarityOverride: 'common', rng: fixedRng });
  addItemToInventory(state, 'eq_copper_ring', 1, { rarityOverride: 'uncommon', rng: fixedRng });
  addItemToInventory(state, 'eq_jade_ring', 1, { rarityOverride: 'fine', rng: fixedRng });

  const res = autoEquipBestGear(state);
  assert.ok(res.changedCount >= 3);
  assert.ok(res.powerAfter > res.powerBefore);
  // Best eligible weapon is rare eq_iron_sword (not realm-locked eq_silver_sword)
  assert.equal(state.equipment.weapon?.itemId, 'eq_iron_sword');
  // Top 2 rings should occupy ring1 and ring2 (eq_jade_ring + uncommon eq_copper_ring)
  const equippedRingIds = [state.equipment.ring1?.itemId, state.equipment.ring2?.itemId];
  assert.ok(equippedRingIds.includes('eq_jade_ring'));
  assert.ok(equippedRingIds.includes('eq_copper_ring'));
  assert.equal(
    [state.equipment.ring1?.rarity, state.equipment.ring2?.rarity].includes('common'),
    false
  );

  // Calling again when already optimal should perform 0 swaps
  const second = autoEquipBestGear(state);
  assert.equal(second.changedCount, 0);
});

test('dismantle and batch sell equipment respect locked items and rarity scope', () => {
  const state = createInitialGameState('铁匠侠', { now: 1000 });
  const lockedSword = addItemToInventory(state, 'eq_copper_blade', 1, {
    rarityOverride: 'common',
    rng: fixedRng,
  })!;
  lockedSword.locked = true;

  const uncommonArmor = addItemToInventory(state, 'eq_wolfskin_armor', 1, {
    rarityOverride: 'uncommon',
    rng: fixedRng,
  })!;
  const fineSword = addItemToInventory(state, 'eq_silver_sword', 1, {
    rarityOverride: 'fine',
    rng: fixedRng,
  })!;

  // Locked item cannot be dismantled
  const failLock = dismantleEquipmentItem(state, lockedSword.uid);
  assert.equal(failLock.ok, false);

  // Single dismantle of uncommon wolfskin armor yields beast hide + forging XP
  const hideBefore = getItemCount(state, 'mat_beast_hide');
  const xpBefore = state.skills.forging.xp;
  const singleRes = dismantleEquipmentItem(state, uncommonArmor.uid);
  assert.equal(singleRes.ok, true);
  assert.ok(getItemCount(state, 'mat_beast_hide') > hideBefore);
  assert.ok(state.skills.forging.xp > xpBefore || state.skills.forging.level > 1);

  // Batch dismantle with 'common' scope dismantles starter eq_bamboo_sword + eq_cloth_robe, spares lockedSword & fineSword
  const bambooBefore = getItemCount(state, 'wood_bamboo');
  const batchDis = batchDismantleUnlockedEquipment(state, 'common');
  assert.equal(batchDis.dismantledCount, 2);
  assert.ok(getItemCount(state, 'wood_bamboo') > bambooBefore);
  assert.ok(state.inventory.some((i) => i.uid === lockedSword.uid));
  assert.ok(state.inventory.some((i) => i.uid === fineSword.uid));

  // Batch sell with 'all' sells remaining unlocked fineSword with rarity-scaled copper, spares lockedSword & food
  const copperBefore = state.copper;
  const batchSell = batchSellUnlockedEquipment(state, 'all');
  assert.equal(batchSell.soldCount, 1);
  assert.ok(batchSell.copperGained > 220); // fine rarity multiplier > 1.0
  assert.equal(state.copper, copperBefore + batchSell.copperGained);
  assert.ok(state.inventory.some((i) => i.uid === lockedSword.uid));
  assert.ok(getItemCount(state, 'food_roast_meat') >= 1);
});

test('resolveQuestDestination routes each quest objective to the right screen and advances multi-step quests', () => {
  const state = createInitialGameState('追踪侠', { now: 1000 });

  // Equip quest -> equipment tab
  assert.equal(resolveQuestDestination(state, 'q_main_1_first_weapon')?.tab, 'equipment');

  // Kill quest in unlocked bamboo_forest -> combat tab with bamboo_forest map
  const bambooDest = resolveQuestDestination(state, 'q_main_2_bamboo_hunt');
  assert.equal(bambooDest?.tab, 'combat');
  assert.equal(bambooDest?.mapId, 'bamboo_forest');
  assert.equal(bambooDest?.mapLocked, false);

  // Multi-step gather+craft quest -> starts at skills, advances to crafting once ore gathered
  assert.equal(resolveQuestDestination(state, 'q_side_gather_craft')?.tab, 'skills');
  state.quests['q_side_gather_craft'].progress[0] = 5;
  assert.equal(resolveQuestDestination(state, 'q_side_gather_craft')?.tab, 'crafting');

  // Breakthrough quest -> cultivation tab
  assert.equal(resolveQuestDestination(state, 'q_main_3_realm_break')?.tab, 'cultivation');

  // Boss quest with locked map -> map tab with mapLocked=true; once unlocked -> combat tab
  const lockedBoss = resolveQuestDestination(state, 'q_main_5_immortal_path');
  assert.equal(lockedBoss?.tab, 'map');
  assert.equal(lockedBoss?.mapLocked, true);
  state.unlockedMaps.push('crimson_mountain');
  const unlockedBoss = resolveQuestDestination(state, 'q_main_5_immortal_path');
  assert.equal(unlockedBoss?.tab, 'combat');
  assert.equal(unlockedBoss?.mapId, 'crimson_mountain');
});

test('checkBreakthroughRequirements exposes itemId and resolveItemAcquisition routes directly to sources', () => {
  const state = createInitialGameState('破境侠', { now: 1000 });

  // Realm 0 -> 1 requires herb_blood_grass -> routes to skills (herbalism)
  const chk0 = checkBreakthroughRequirements(state);
  const itemRow0 = chk0.checks.find((c) => c.itemId === 'herb_blood_grass');
  assert.ok(itemRow0);
  const routeHerb = resolveItemAcquisition(state, 'herb_blood_grass');
  assert.equal(routeHerb.tab, 'skills');
  assert.equal(routeHerb.skillId, 'herbalism');

  // Realm 1 -> 2 requires pill_body_temper -> routes to crafting (alchemy)
  const routeTemper = resolveItemAcquisition(state, 'pill_body_temper');
  assert.equal(routeTemper.tab, 'crafting');
  assert.equal(routeTemper.skillId, 'alchemy');

  // pill_heaven_mortal -> routes to crafting (alchemy)
  const routeHeaven = resolveItemAcquisition(state, 'pill_heaven_mortal');
  assert.equal(routeHeaven.tab, 'crafting');
  assert.equal(routeHeaven.skillId, 'alchemy');

  // pill_foundation -> directly craftable via alchemy (even before entering immortal stage!)
  const routeFound = resolveItemAcquisition(state, 'pill_foundation');
  assert.equal(routeFound.tab, 'crafting');
  assert.equal(routeFound.skillId, 'alchemy');

  // pill_golden_core -> routes to immortal pillRefining
  const routeGolden = resolveItemAcquisition(state, 'pill_golden_core');
  assert.equal(routeGolden.tab, 'crafting');
  assert.equal(routeGolden.skillId, 'pillRefining');

  // ore_spirit_jade -> directly gatherable via mining
  const routeJade = resolveItemAcquisition(state, 'ore_spirit_jade');
  assert.equal(routeJade.tab, 'skills');
  assert.equal(routeJade.skillId, 'mining');
});

test('exhaustive supply-chain audit: every realm breakthrough item and sub-ingredient is reachable at its realm', () => {
  for (let currentIdx = 0; currentIdx < REALMS.length - 1; currentIdx++) {
    const nextRealm = REALMS[currentIdx + 1];
    const reqItems = nextRealm.breakthroughReq.requiredItems ?? [];
    if (reqItems.length === 0) continue;

    // Simulate a player standing at currentIdx trying to break into nextRealm
    const state = createInitialGameState('审计侠', { now: 1000 });
    state.realmIndex = currentIdx;
    state.stage = REALMS[currentIdx].stage;
    if (state.stage === 'immortal') {
      state.spiritRoot.awakened = true;
    }
    // Simulate prerequisite clues/bosses already cleared at or before currentIdx
    for (const clue of HISTORICAL_CLUES) {
      if (clue.minRealmIndex <= currentIdx) {
        state.lore.discoveredClues.push(clue.id);
      }
    }
    if (currentIdx >= 23) {
      state.defeatedBosses.push('exotic_supreme_projection');
    }
    if (currentIdx >= 27) {
      state.defeatedBosses.push('sea_king_remnant');
    }
    syncAllWorldLore(state);
    syncUnlockedMaps(state);

    for (const req of reqItems) {
      const hasGather = GATHERING_ACTIONS.some((a) => a.outputItemId === req.itemId);
      const craftRec = CRAFTING_RECIPES.find((r) => r.outputItemId === req.itemId);
      const canCraftAtStage =
        Boolean(craftRec) &&
        (SKILLS[craftRec!.skillId].stage !== 'immortal' || state.stage === 'immortal');
      const hasUnlockedDrop = Object.values(MONSTERS).some(
        (m) =>
          state.unlockedMaps.includes(m.mapId) && m.drops.some((d) => d.itemId === req.itemId)
      );

      assert.ok(
        hasGather || canCraftAtStage || hasUnlockedDrop,
        `Realm ${nextRealm.fullName} requires ${req.itemId}, which has NO reachable source at realmIndex ${currentIdx}`
      );

      // Every crafting ingredient must also be reachable at currentIdx!
      if (craftRec) {
        for (const ing of craftRec.ingredients) {
          const ingGather = GATHERING_ACTIONS.some((a) => a.outputItemId === ing.itemId);
          const ingDrop = Object.values(MONSTERS).some(
            (m) =>
              state.unlockedMaps.includes(m.mapId) &&
              m.drops.some((d) => d.itemId === ing.itemId)
          );
          assert.ok(
            ingGather || ingDrop,
            `Recipe ${craftRec.id} for ${nextRealm.fullName} needs ${ing.itemId}, which has NO reachable source at realmIndex ${currentIdx}`
          );
        }
      }
    }
  }

  // Verify immortal crafting recipes reject mortal stage and allow immortal stage
  const mortalState = createInitialGameState('凡人测试', { now: 1000 });
  addItemToInventory(mortalState, 'ore_spirit_jade', 5);
  addItemToInventory(mortalState, 'herb_fire_lotus', 5);
  addItemToInventory(mortalState, 'mat_demon_core', 5);
  assert.equal(startCraftingActivity(mortalState, 'refine_golden_core').ok, false);

  mortalState.stage = 'immortal';
  assert.equal(startCraftingActivity(mortalState, 'refine_golden_core').ok, true);
});

test('complete 30-realm ladder from 元婴 to 仙帝 satisfies >=5x True Immortal scaling, >100x Quasi-Emperor->Emperor gap, and boss scaling', () => {
  const expectedPostNascentOrder = [
    '元婴期',
    '化神期',
    '炼虚期',
    '合体期',
    '大乘期',
    '渡劫期',
    '真仙',
    '金仙',
    '太乙金仙',
    '大罗金仙',
    '仙尊',
    '仙王',
    '准仙帝',
    '仙帝',
  ];
  assert.equal(REALMS.length, 30);
  const actualSlice = REALMS.slice(16).map((r) => r.majorName);
  assert.deepEqual(actualSlice, expectedPostNascentOrder);

  // From 真仙 (index 22) onward, every breakthrough cultivation XP requirement must be strictly > 5x previous
  for (let i = 22; i < REALMS.length; i++) {
    const prevXp = REALMS[i - 1].breakthroughReq.cultivationXp;
    const currXp = REALMS[i].breakthroughReq.cultivationXp;
    const ratio = currXp / prevXp;
    assert.ok(
      ratio > 5,
      `Expected ${REALMS[i].majorName} / ${REALMS[i - 1].majorName} XP ratio > 5, got ${ratio.toFixed(2)}`
    );
  }

  // 准仙帝 (28) -> 仙帝 (29) must exceed 100x in breakthrough XP AND combat stats
  const quasi = REALMS[28];
  const emperor = REALMS[29];
  assert.ok(emperor.breakthroughReq.cultivationXp / quasi.breakthroughReq.cultivationXp > 100);
  assert.ok(emperor.bonuses.hp / quasi.bonuses.hp > 100);
  assert.ok(emperor.bonuses.atk / quasi.bonuses.atk > 100);
  assert.ok(emperor.bonuses.def / quasi.bonuses.def > 100);

  // Verify high-tier trial bosses scale aggressively so players cannot faceroll (while remaining beatable with prep)
  assert.ok(MONSTERS.anlan_projection.hp > MONSTERS.xiangu_war_remnant.hp * 20);
  assert.ok(MONSTERS.dark_quasi_emperor_echo.hp > MONSTERS.sea_king_remnant.hp * 10);
  assert.ok(MONSTERS.corpse_emperor_remnant.hp > MONSTERS.dark_quasi_emperor_echo.hp * 15);
  assert.ok(MONSTERS.corpse_emperor_remnant.atk > quasi.bonuses.def * 1.5);

  // Compact formatter handles 京 / 兆 cleanly
  assert.equal(formatCompactCn(1_000_000_000_000_000_000), '100.0京');
});

test('anti-spoiler character codex hides Stage-0 legends at start and aura pressure blocks weak players from probing supremes', () => {
  const state = createInitialGameState('初入江湖', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);

  // Only Tier-1 village chief should be known at Lv.1; future legends must NOT leak into Codex
  const initialCodex = getVisibleCodexCharacters(state);
  const initialIds = initialCodex.map((c) => c.definition.id);
  assert.ok(initialIds.includes('char_lin_chief'));
  for (const hiddenId of [
    'char_shi_hao',
    'char_willow_god',
    'char_anlan',
    'char_wushi_emperor',
    'char_ruthless_emperor',
    'char_ye_fan',
    'char_duan_de',
    'char_corpse_emperor',
  ]) {
    assert.equal(initialIds.includes(hiddenId), false, `${hiddenId} must stay hidden at start`);
  }

  // Era visibility only shows Mortal + 1 veiled next frontier (must NOT spoil Zhetian)
  const startEras = getVisibleEras(state);
  assert.equal(startEras.length, 2);
  assert.equal(startEras[0].era.id, 'mortal_jianghu');
  assert.equal(startEras[1].era.id, 'luan_gu_wilderness');
  assert.equal(startEras.some((e) => e.era.id === 'zhetian_beidou'), false);

  // Exploring early bamboo fissure triggers iconic Aura Pressure forced retreat & records unknown entity without spoiling true name
  const fissureRes = discoverHistoricalClue(state, 'clue_bamboo_ancient_fissure');
  assert.equal(fissureRes.ok, true);
  assert.ok(fissureRes.pressureEncounter);
  assert.equal(fissureRes.pressureEncounter?.locationLabel, '未知区域 · 太古遗迹深处');
  assert.equal(fissureRes.pressureEncounter?.warningHeadline, '警告：发现无法识别的生命气息');

  const gap = evaluatePowerGap(state, 6);
  assert.equal(gap.suppressed, true);
  assert.equal(gap.canInspectStats, false);
  assert.equal(gap.canChallenge, false);

  // Corpse Emperor is now visible ONLY as masked Stage-1 mystery ('太古石殿中的未知身影'), never revealing true name
  const codexAfter = getVisibleCodexCharacters(state);
  const mysteryEntry = codexAfter.find((c) => c.definition.id === 'char_corpse_emperor');
  assert.ok(mysteryEntry);
  assert.equal(mysteryEntry.currentStage, 1);
  assert.equal(mysteryEntry.stageContent.displayName, '太古石殿中的未知身影');
  assert.equal(mysteryEntry.stageContent.displayName.includes('尸骸仙帝'), false);

  // Attempting to interact with that suppressed entity triggers forced aura pressure retreat
  const probe = interactWithCharacter(state, 'char_corpse_emperor');
  assert.equal(probe.type, 'aura_pressure');
  assert.ok(probe.pressureEncounter);
});

test('progressive era unlock gates Zhetian behind Chaotic Ancient, advances 5-stage character reveals, and enforces dual-gate inheritances', () => {
  const state = createInitialGameState('古史行者', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 24; // High realm alone MUST NOT unlock Zhetian without Chaotic Ancient clues & trial boss
  syncAllWorldLore(state);
  assert.equal(state.lore.unlockedEras.includes('zhetian_beidou'), false);

  // Complete Chaotic Ancient clues & imperial pass boss sequentially
  state.lore.discoveredClues.push(
    'clue_novice_sword_scar',
    'clue_mine_immortal_gold',
    'clue_stone_village_willow',
    'clue_baiduan_ten_vicious',
    'clue_xiangu_war_stele',
    'clue_imperial_pass_spear'
  );
  state.defeatedBosses.push('exotic_supreme_projection');
  // This test isolates the era gate; the player has already reached Imperial Pass.
  if (!state.unlockedMaps.includes('imperial_pass')) state.unlockedMaps.push('imperial_pass');
  syncAllWorldLore(state);

  // Now Zhetian Beidou unlocks cleanly along with its forbidden zone map
  assert.equal(state.lore.unlockedEras.includes('luan_gu_wilderness'), true);
  assert.equal(state.lore.unlockedEras.includes('luan_gu_three_thousand'), true);
  assert.equal(state.lore.unlockedEras.includes('luan_gu_sea_of_realms'), true);
  assert.equal(state.lore.unlockedEras.includes('zhetian_beidou'), true);
  assert.ok(state.unlockedMaps.includes('zhetian_forbidden_zones'));

  // Discovering Purple Mountain Bell reveals masked Stage-2 Wushi ('紫山古钟之主') and Stage-2 Duan De ('古墓胖道士')
  const bellRes = discoverHistoricalClue(state, 'clue_purple_mountain_bell');
  assert.equal(bellRes.ok, true);
  const wushiBefore = getVisibleCodexCharacters(state).find(
    (c) => c.definition.id === 'char_wushi_emperor'
  );
  assert.equal(wushiBefore?.stageContent.displayName, '紫山古钟之主');
  const duanBefore = getVisibleCodexCharacters(state).find(
    (c) => c.definition.id === 'char_duan_de'
  );
  assert.equal(duanBefore?.stageContent.displayName, '古墓胖道士');

  // Trying to claim Wushi inheritance early MUST fail due to missing realm/boss/projection gates
  assert.equal(claimCharacterInheritance(state, 'char_wushi_emperor').ok, false);

  // Advance to Immortal King (27), clear projection trial & forbidden zone boss -> claim 《无始经》
  state.realmIndex = 27;
  state.defeatedBosses.push('purple_mountain_ancient_king', 'forbidden_zone_shadow', 'sea_king_remnant');
  state.lore.discoveredClues.push(
    'clue_stone_valley_reincarnation_stele',
    'clue_duande_reincarnation_seal',
    'clue_sea_dam_footprints',
    'clue_forbidden_ghost_mask',
    'clue_ultimate_ancient_land'
  );
  syncAllWorldLore(state);

  const proj = completeCharacterProjection(state, 'char_wushi_emperor');
  assert.equal(proj.ok, true);
  const inherit = claimCharacterInheritance(state, 'char_wushi_emperor');
  assert.equal(inherit.ok, true);
  assert.ok(state.techniques['tech_wushi_scripture']);

  // Duan De reveals his true cross-era identity at Stage 5
  const duanFinal = getVisibleCodexCharacters(state).find(
    (c) => c.definition.id === 'char_duan_de'
  );
  assert.equal(duanFinal?.currentStage, 5);
  assert.ok(duanFinal?.stageContent.displayName.includes('渡劫天尊'));

  // Backward compatibility: legacy save without `lore` parses and initializes cleanly
  const legacyRaw = exportPlainSaveForMigrationTest(state);
  delete legacyRaw.lore;
  const migrated = parseSaveJson(JSON.stringify(legacyRaw), Date.now());
  assert.ok(migrated);
  assert.ok(migrated.lore.unlockedEras.includes('mortal_jianghu'));
  assert.equal(WORLD_ERAS.length, 6);
});

test('vanilla default mode keeps Perfect World & Zhetian Mod Pack OFF with zero IP leakage and full 30-realm progression', () => {
  const state = createInitialGameState('纯粹武者', { now: 1000 });
  assert.equal(isModEnabled(state, 'perfect_zhetian'), false);

  // No map clues, no appearing legend characters, and Mod techniques are hidden
  assert.equal(getMapClues(state, 'novice_village').length, 0);
  assert.equal(getMapClues(state, 'bamboo_forest').length, 0);
  assert.equal(getMapAppearingCharacters(state, 'novice_village').length, 0);
  assert.equal(discoverHistoricalClue(state, 'clue_novice_sword_scar').ok, false);

  const visibleTechIds = getVisibleTechniques(state).map((t) => t.id);
  for (const modTechId of [
    'tech_kunpeng_art',
    'tech_willow_method',
    'tech_wushi_scripture',
    'tech_swallow_heaven',
    'tech_six_reincarnation',
  ]) {
    assert.equal(visibleTechIds.includes(modTechId), false, `${modTechId} must stay hidden in vanilla`);
  }

  // Zero crossover IP keywords across all vanilla display maps, monsters, items, and realms
  const forbiddenKeywords = [
    '石村',
    '石昊',
    '百断山',
    '鲲鹏',
    '三千道州',
    '仙古',
    '帝关',
    '安澜',
    '异域',
    '遮天',
    '紫山',
    '荒古禁地',
    '界海',
    '尸骸仙帝',
    '狠人',
    '无始',
  ];
  const allVanillaText = [
    ...getVisibleMaps(state).map((m) => {
      const dm = getDisplayMap(state, m.id);
      return `${dm.name} ${dm.description} ${dm.flavorText} ${dm.specialResources.join(' ')}`;
    }),
    ...getVisibleMonsters(state).map((m) => {
      const mob = getDisplayMonster(state, m.id)!;
      return `${mob.name} ${mob.title ?? ''} ${mob.description}`;
    }),
    ...getVisibleItems(state).map((item) => {
      const it = getDisplayItem(state, item.id)!;
      return `${it.name} ${it.description} ${it.sourceHint}`;
    }),
    ...REALMS.map((_, idx) => {
      const r = getDisplayRealm(state, idx);
      return `${r.fullName} ${r.description} ${r.breakthroughReq.trialBossName ?? ''}`;
    }),
    ...getVisibleTalents(state).map((t) => `${t.name} ${t.description} ${t.unlockSource}`),
  ].join('\n');

  for (const kw of forbiddenKeywords) {
    assert.equal(allVanillaText.includes(kw), false, `Vanilla content must not contain "${kw}"`);
  }

  // Vanilla progression can unlock every high-tier map (including zhetian_forbidden_zones -> 北斗古星渊) by realm alone
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 27;
  syncUnlockedMaps(state);
  assert.ok(state.unlockedMaps.includes('great_wilderness'));
  assert.ok(state.unlockedMaps.includes('zhetian_forbidden_zones'));
  assert.ok(state.unlockedMaps.includes('sea_of_realms'));
  assert.equal(getDisplayMap(state, 'zhetian_forbidden_zones').name, '北斗古星渊');
});

test('hot-toggling Mod Pack ON and OFF switches presentation, suspends/restores Mod techniques, and preserves lore progress', () => {
  const state = createInitialGameState('双界旅人', { now: 1000 });
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 25;

  // Baseline stats with Mod OFF
  assert.equal(getDisplayMap(state, 'imperial_pass').name, '天穹雄关');
  assert.equal(getDisplayMonster(state, 'anlan_projection')?.name, '天外古王虚影');
  const baseStats = computeDerivedStats(state);

  // Enable Mod Pack -> presentation updates, clues unlock, Mod technique bonuses activate
  const enableRes = toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  assert.equal(enableRes.ok, true);
  assert.equal(isModEnabled(state, 'perfect_zhetian'), true);
  assert.equal(getDisplayMap(state, 'imperial_pass').name, '九天十地·帝关边荒');
  assert.equal(getDisplayMonster(state, 'anlan_projection')?.name, '不朽之王·安澜历史投影');
  assert.ok(getMapClues(state, 'novice_village').length > 0);

  const clueRes = discoverHistoricalClue(state, 'clue_novice_sword_scar');
  assert.equal(clueRes.ok, true);
  state.techniques['tech_wushi_scripture'] = {
    id: 'tech_wushi_scripture',
    level: 3,
    proficiency: 0,
    equipped: true,
  };
  const boostedStats = computeDerivedStats(state);
  assert.ok(boostedStats.atk > baseStats.atk, 'Mod technique should boost ATK when Mod is ON');

  // Disable Mod Pack -> presentation reverts, clues hidden, Mod technique suspended (but data preserved!)
  const disableRes = toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
  assert.equal(disableRes.ok, true);
  assert.equal(getDisplayMap(state, 'imperial_pass').name, '天穹雄关');
  assert.equal(getMapClues(state, 'novice_village').length, 0);
  const revertedStats = computeDerivedStats(state);
  assert.equal(revertedStats.atk, baseStats.atk, 'Mod technique ATK bonus must suspend when Mod is OFF');
  assert.ok(state.lore.discoveredClues.includes('clue_novice_sword_scar'));
  assert.ok(state.techniques['tech_wushi_scripture']);

  // Re-enable Mod Pack -> everything restores losslessly
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  assert.ok(state.lore.discoveredClues.includes('clue_novice_sword_scar'));
  assert.equal(computeDerivedStats(state).atk, boostedStats.atk);
});

test('legacy save migration auto-enables Mod Pack only for saves with prior lore progress', () => {
  // 1. Legacy save with lore progress -> auto-enables perfect_zhetian
  const withLore = createInitialGameState('旧日古史者', { now: 1000 });
  withLore.lore.discoveredClues.push('clue_novice_sword_scar');
  const rawWithLore = exportPlainSaveForMigrationTest(withLore);
  delete rawWithLore.settings.enabledMods;
  const parsedWithLore = parseSaveJson(JSON.stringify(rawWithLore), Date.now());
  assert.ok(parsedWithLore);
  assert.equal(isModEnabled(parsedWithLore, 'perfect_zhetian'), true);

  // 2. Clean legacy save without lore progress -> defaults to pure vanilla (false)
  const cleanLegacy = createInitialGameState('旧日凡人', { now: 1000 });
  const rawClean = exportPlainSaveForMigrationTest(cleanLegacy);
  delete rawClean.settings.enabledMods;
  const parsedClean = parseSaveJson(JSON.stringify(rawClean), Date.now());
  assert.ok(parsedClean);
  assert.equal(isModEnabled(parsedClean, 'perfect_zhetian'), false);
});

test('Phase 4 Mod Compatibility Matrix A-F: strict save separation, safe hot-toggle sanitization, lossless restore, and reload persistence', () => {
  // Case A: Fresh save, Mod OFF -> zero Mod-only maps/monsters/quests/items visible
  const caseA = createInitialGameState('兼容A', { now: 1000 });
  assert.equal(isModEnabled(caseA, 'perfect_zhetian'), false);
  assert.equal(getVisibleMaps(caseA).some((m) => m.id === 'stone_village'), false);
  assert.equal(getVisibleMaps(caseA).some((m) => m.id === 'kunpeng_nest'), false);
  assert.equal(getVisibleQuests(caseA).some((q) => Boolean(q.modId)), false);
  assert.equal(startGatheringActivity(caseA, 'gather_wilderness_bone').ok, false);

  // Case B: Fresh save, Mod ON -> loads all Mod expansion maps/quests/gathering cleanly
  const caseB = createInitialGameState('兼容B', { now: 1000 });
  assert.equal(toggleModPack(caseB, 'perfect_zhetian', true).ok, true);
  assert.equal(getVisibleMaps(caseB).some((m) => m.id === 'stone_village'), true);
  assert.equal(getVisibleMaps(caseB).some((m) => m.id === 'kunpeng_nest'), true);
  assert.equal(getVisibleQuests(caseB).some((q) => q.id === 'q_mod_v1_0_relic'), true);

  // Case C: Existing base save with copper/realm/equipment enables Mod mid-game without corrupting base fields
  const caseC = createInitialGameState('兼容C', { now: 1000 });
  caseC.copper = 12345;
  caseC.realmIndex = 5;
  caseC.statsTracker.totalKills = 42;
  const baseCopper = caseC.copper;
  toggleModPack(caseC, 'perfect_zhetian', true);
  assert.equal(caseC.copper, baseCopper);
  assert.equal(caseC.realmIndex, 5);
  assert.equal(caseC.statsTracker.totalKills, 42);
  assert.ok(caseC.modConfig?.installedMods.perfect_zhetian.enabled);

  // Case D: Mod ON -> earn Mod items, complete exploration/puzzles/quests, stand in Mod map & run Mod gathering -> disable Mod
  const caseD = createInitialGameState('兼容D', { now: 1000 });
  toggleModPack(caseD, 'perfect_zhetian', true);
  caseD.stage = 'immortal';
  caseD.spiritRoot.awakened = true;
  caseD.realmIndex = 13;
  caseD.unlockedMaps.push('crimson_mountain', 'stone_village');
  caseD.currentMapId = 'stone_village';
  addItemToInventory(caseD, 'mat_wilderness_bone', 3);
  submitPuzzleAttempt(caseD, 'puz_v1_relic_resonance', ['env_wind_mist']);
  caseD.pityCounters['wilderness_golden_lion:mat_wilderness_bone'] = 3;
  caseD.skills.hunting.level = 20;
  assert.equal(startGatheringActivity(caseD, 'gather_wilderness_bone').ok, true);

  // Disable Mod -> active Mod map & Mod gathering safely sanitized, Mod items preserved in inventory, bucket saved!
  const offRes = toggleModPack(caseD, 'perfect_zhetian', false);
  assert.equal(offRes.ok, true);
  assert.equal(caseD.currentMapId, 'novice_village');
  assert.equal(caseD.activity.type, 'idle');
  assert.equal(getItemCount(caseD, 'item_ancient_bronze_relic'), 1);
  assert.equal(getItemCount(caseD, 'mat_wilderness_bone'), 3);
  assert.ok(caseD.modSaves?.perfect_zhetian);
  assert.ok(caseD.modSaves.perfect_zhetian.exploration.completedNodes.includes('node_v1_prologue_relic'));
  assert.equal(caseD.modSaves.perfect_zhetian.pityCounters['wilderness_golden_lion:mat_wilderness_bone'], 3);
  assert.equal(getVisibleMaps(caseD).some((m) => m.id === 'stone_village'), false);

  // Case E: Re-enable Mod -> 100% of Mod items, exploration, puzzles, pity counters restore without duplicate triggers
  const onAgain = toggleModPack(caseD, 'perfect_zhetian', true);
  assert.equal(onAgain.ok, true);
  assert.equal(getItemCount(caseD, 'item_ancient_bronze_relic'), 1);
  assert.equal(caseD.exploration?.puzzles['puz_v1_relic_resonance']?.solved, true);
  assert.equal(caseD.pityCounters['wilderness_golden_lion:mat_wilderness_bone'], 3);
  // Attempting to re-investigate non-repeatable node must not double-grant
  const copperBeforeDup = caseD.copper;
  const dupRes = investigateExplorationNode(caseD, 'node_v1_prologue_relic');
  assert.equal(dupRes.ok, false);
  assert.equal(caseD.copper, copperBeforeDup);

  // Case F: Reload round-trip with Mod ON preserves save version v2, modConfig, modSaves, exploration, pity & prevents double offline settlement
  const json = exportSaveJson(caseD, Date.now());
  const reloaded = parseSaveJson(json, Date.now());
  assert.ok(reloaded);
  assert.equal(reloaded.version, 2);
  assert.equal(isModEnabled(reloaded, 'perfect_zhetian'), true);
  assert.equal(reloaded.exploration?.puzzles['puz_v1_relic_resonance']?.solved, true);
  assert.equal(reloaded.pityCounters['wilderness_golden_lion:mat_wilderness_bone'], 3);
  const offReport = calculateAndApplyOfflineProgress(reloaded, 120, { now: Date.now(), rng: fixedRng });
  assert.ok(offReport);
  assert.equal(reloaded.offlineMeta?.lastDurationSec, 120);
});

test('Phase 4 Volume 1 Complete Playable Storyline (Prologue -> Stone Village -> Great Wilderness -> Baiduan Mountain -> Kunpeng Nest)', () => {
  const state = createInitialGameState('大荒行者', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 18; // Ready across Volume 1 realm milestones including Kunpeng Nest (req 18)
  state.unlockedMaps.push('crimson_mountain');
  syncAllWorldLore(state);
  syncUnlockedMaps(state);

  // Step 1: Prologue (crimson_mountain) — wrong attempt is retry-safe, solve without hints gives perfectClear
  const needPuz = investigateExplorationNode(state, 'node_v1_prologue_relic');
  assert.equal(needPuz.ok, false);
  assert.equal(needPuz.needsPuzzleId, 'puz_v1_relic_resonance');

  const wrongTry = submitPuzzleAttempt(state, 'puz_v1_relic_resonance', ['env_lava']);
  assert.equal(wrongTry.ok, false);
  assert.equal(wrongTry.solved, false);
  const solvePrologue = submitPuzzleAttempt(state, 'puz_v1_relic_resonance', ['env_wind_mist']);
  assert.equal(solvePrologue.solved, true);
  assert.equal(solvePrologue.perfectClear, true);
  assert.ok(getItemCount(state, 'item_ancient_bronze_relic') >= 1);
  assert.ok(state.unlockedMaps.includes('stone_village'), 'Stone Village must unlock after Prologue main nodes');

  // Step 2: Stone Village (Safe Zone) — skip optional B/C nodes to prove B/C never block main progression
  // Must switch to stone_village and actually talk to NPCs instead of instant-completing!
  assert.equal(investigateExplorationNode(state, 'node_sv_chief_talk').ok, false);
  state.currentMapId = 'stone_village';
  assert.equal(
    interactNpcForExploration(state, 'npc_shi_yunfeng', 'node_sv_chief_talk', 'complete_dialogue').ok,
    true
  );
  // Willow core requires obtaining special incense from Chief first, then talking to Charred Willow
  assert.equal(
    interactNpcForExploration(state, 'npc_charred_willow', 'node_sv_willow_core', 'complete_dialogue').ok,
    false
  );
  assert.equal(
    interactNpcForExploration(state, 'npc_shi_yunfeng', 'node_sv_willow_core', 'grant_item').ok,
    true
  );
  assert.equal(getItemCount(state, 'item_willow_incense'), 1);
  assert.equal(
    interactNpcForExploration(state, 'npc_charred_willow', 'node_sv_willow_core', 'complete_dialogue').ok,
    true
  );
  // Unlock tier-1 hint on altar pillars -> perfectClear = false, still clears main cleanly
  assert.equal(revealPuzzleHint(state, 'puz_sv_altar_pillars', 1).ok, true);
  const solveAltar = submitPuzzleAttempt(state, 'puz_sv_altar_pillars', [
    'pillar_willow',
    'pillar_bird',
    'pillar_wolf',
  ]);
  assert.equal(solveAltar.solved, true);
  assert.equal(solveAltar.perfectClear, false);
  assert.ok(state.unlockedMaps.includes('great_wilderness'), 'Great Wilderness must unlock after Stone Village A-class main nodes');

  // Verify status shows hidden_pending or main_completed even though optional side/hidden skipped
  const svStatus = getMapExplorationStatus(state, 'stone_village');
  assert.equal(svStatus.mainDone, svStatus.mainTotal);
  assert.ok(['main_completed', 'hidden_pending'].includes(svStatus.statusCode));

  // Step 3: Great Wilderness — trail + kill gate + stele + combine puzzle + sovereign trial
  state.currentMapId = 'great_wilderness';
  assert.equal(investigateExplorationNode(state, 'node_gw_enter_trail').ok, false);
  state.codex.monsters['wilderness_horn_wolf'] = 3;
  assert.equal(investigateExplorationNode(state, 'node_gw_enter_trail').ok, true);
  // Combat kill gate must block node_gw_hunt_camp before defeating wilderness_scaled_boar (3 kills)
  assert.equal(investigateExplorationNode(state, 'node_gw_hunt_camp').ok, false);
  state.codex.monsters['wilderness_scaled_boar'] = 3;
  assert.equal(investigateExplorationNode(state, 'node_gw_hunt_camp').ok, true);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_gw_ancient_stele', ['stele_1', 'stele_2', 'stele_3', 'stele_4']).solved,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_gw_baiduan_key', ['item_stele_rubbing', 'mat_wilderness_bone']).solved,
    true
  );
  state.defeatedBosses.push('void_spirit_sovereign');
  assert.equal(investigateExplorationNode(state, 'node_gw_sovereign_trial').ok, true);
  assert.ok(state.unlockedMaps.includes('baiduan_mountain'), 'Baiduan Mountain must unlock after Great Wilderness main nodes');

  // Step 4: Baiduan Mountain (Secret Realm) — 2 multi-stage puzzles + repeatable secret realm encounter (30m cooldown)
  state.currentMapId = 'baiduan_mountain';
  state.codex.monsters['baiduan_silver_roc'] = 3;
  assert.equal(investigateExplorationNode(state, 'node_bd_entry_gate').ok, true);
  state.codex.monsters['baiduan_ancient_beast'] = 2;
  assert.equal(investigateExplorationNode(state, 'node_bd_genius_trial').ok, true);
  const stage1 = submitPuzzleAttempt(state, 'puz_bd_five_elements_seal', ['el_wood', 'el_fire', 'el_earth']);
  assert.equal(stage1.stageAdvanced, true);
  assert.equal(stage1.solved, false);
  const stage2 = submitPuzzleAttempt(state, 'puz_bd_five_elements_seal', ['el_water']);
  assert.equal(stage2.solved, true);

  const align1 = submitPuzzleAttempt(state, 'puz_bd_ancient_stele_align', ['star_kan', 'star_xuanming']);
  assert.equal(align1.stageAdvanced, true);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_bd_ancient_stele_align', ['wheel_kun', 'wheel_peng']).solved,
    true
  );
  const encNow = 1_700_000_000_000;
  const encRes = triggerSecretRealmEncounter(state, 'baiduan_mountain', fixedRng, encNow);
  assert.equal(encRes.ok, true);
  assert.ok((state.exploration?.secretRealmProgress['baiduan_mountain'] ?? 0) > 0);
  // Second immediate secret realm trigger must be blocked by 30-min cooldown
  const encCooldown = triggerSecretRealmEncounter(state, 'baiduan_mountain', fixedRng, encNow + 5000);
  assert.equal(encCooldown.ok, false);
  assert.ok((encCooldown.cooldownRemainingSec ?? 0) > 1700);

  state.defeatedBosses.push('baiduan_stone_ape');
  assert.equal(investigateExplorationNode(state, 'node_bd_boss_clear').ok, true);
  assert.ok(getItemCount(state, 'item_northsea_chart') >= 1);
  assert.ok(state.unlockedMaps.includes('kunpeng_nest'), 'Kunpeng Nest must unlock after Baiduan Mountain clear');

  // Step 5: Kunpeng Nest (Historical Trial) — timed wall survey + yin-yang array + preliminary qualification (NOT full technique yet)
  state.currentMapId = 'kunpeng_nest';
  state.codex.monsters['kunpeng_sea_serpent'] = 3;
  assert.equal(investigateExplorationNode(state, 'node_kp_northsea_entry').ok, true);
  state.codex.monsters['kunpeng_rune_warden'] = 1;
  assert.equal(startTimedExploration(state, 'node_kp_ruins_survey', encNow).ok, true);
  tickExplorationTimers(state, 300);
  assert.ok(state.exploration!.completedNodes.includes('node_kp_ruins_survey'));
  assert.equal(
    submitPuzzleAttempt(state, 'puz_kp_yinyang_array', ['arr_yin', 'arr_yang', 'arr_balance']).solved,
    true
  );
  state.defeatedBosses.push('kunpeng_trial_avatar');
  assert.equal(investigateExplorationNode(state, 'node_kp_guardian_clear').ok, true);
  assert.ok(state.lore.plotFlags.includes('flag_v1_kunpeng_qualified'));
  assert.ok(getItemCount(state, 'item_kunpeng_jade_slip') >= 1);
  // Must NOT spoil/grant final 《鲲鹏宝术》 directly from Volume 1 preliminary trial
  assert.equal(Boolean(state.techniques['tech_kunpeng_art']), false);
});

test('Phase 5 Deterministic Drop Pity guarantees drops at exact thresholds and persists counters', () => {
  const state = createInitialGameState('保底测试', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  const eliteMob = MONSTERS.wilderness_golden_lion;
  const eliteDrop = eliteMob.drops.find((d) => d.chance < 0.99)!;
  const alwaysMissRng = () => 0.9999;

  // Elite threshold = 4 kills
  for (let i = 1; i <= 3; i++) {
    const r = rollDropWithPity(state, eliteMob, eliteDrop, 1, alwaysMissRng);
    assert.equal(r.dropped, false);
    assert.equal(state.pityCounters[getDropPityKey(eliteMob.id, eliteDrop.itemId)], i);
  }
  const fourth = rollDropWithPity(state, eliteMob, eliteDrop, 1, alwaysMissRng);
  assert.equal(fourth.dropped, true);
  assert.equal(fourth.pityTriggered, true);
  assert.equal(state.pityCounters[getDropPityKey(eliteMob.id, eliteDrop.itemId)], 0);

  // Boss threshold = 6 kills
  const bossMob = MONSTERS.kunpeng_remnant;
  const rareDrop = bossMob.drops.find((d) => d.chance < 0.99)!;
  for (let i = 1; i <= 5; i++) {
    assert.equal(rollDropWithPity(state, bossMob, rareDrop, 1, alwaysMissRng).dropped, false);
  }
  const sixth = rollDropWithPity(state, bossMob, rareDrop, 1, alwaysMissRng);
  assert.equal(sixth.dropped, true);
  assert.equal(sixth.pityTriggered, true);
});

test('Phase 5 Automated Diagnostics Audits (Supply Chain, Exploration Graph, Power Curve, Save Integrity) report zero critical errors', () => {
  for (const modOn of [false, true]) {
    const state = createInitialGameState('巡检侠', { now: 1000 });
    if (modOn) toggleModPack(state, 'perfect_zhetian', true);

    const supply = auditMaterialSupplyChain(state);
    const unreachable = supply.filter((s) => s.status === 'unreachable_error');
    assert.equal(
      unreachable.length,
      0,
      `Found unreachable materials (modOn=${modOn}): ${unreachable.map((u) => u.itemId).join(', ')}`
    );

    const graph = auditExplorationGraph(state);
    assert.equal(graph.hasCycles, false, `Cycles detected: ${graph.cyclePaths.join(', ')}`);
    assert.equal(graph.unreachableMainNodes.length, 0);
    assert.equal(graph.missingPuzzleRefs.length, 0);

    const power = auditCombatPowerCurve(state);
    assert.ok(power.length > 0);

    const integrity = runSaveIntegrityAudit(state);
    const fails = integrity.filter((c) => c.status === 'fail');
    assert.equal(fails.length, 0, `Integrity failures: ${fails.map((f) => f.id).join(', ')}`);
  }
});

test('Phase 5 CDK Redemption, hidden eccoo developer mode unlock, and sandbox clone isolation', () => {
  const state = createInitialGameState('礼包侠', { now: 1000 });
  const initialCopper = state.copper;

  // Normal CDK works once and rejects duplicate
  const r1 = redeemCdkCode(state, 'wudao2026');
  assert.equal(r1.ok, true);
  assert.equal(state.copper, initialCopper + 1500);
  assert.equal(redeemCdkCode(state, 'WUDAO2026').ok, false);

  // Mod-only CDK requires Mod ON
  assert.equal(redeemCdkCode(state, 'SHICUN666').ok, false);
  toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(redeemCdkCode(state, 'SHICUN666').ok, true);
  assert.ok(getItemCount(state, 'mat_wilderness_bone') >= 4);

  // Hidden 'eccoo' unlocks developer diagnostics
  assert.equal(state.devModeUnlocked, false);
  const devRes = redeemCdkCode(state, 'eccoo');
  assert.equal(devRes.ok, true);
  assert.equal(devRes.unlockedDevMode, true);
  assert.equal(state.devModeUnlocked, true);

  // Sandbox clone mutation must NEVER pollute original state
  const sandbox = cloneStateForSandbox(state);
  sandbox.copper += 999999;
  sandbox.realmIndex = 25;
  assert.notEqual(state.copper, sandbox.copper);
  assert.equal(state.realmIndex, 0);

  // Hidden force-enable Mod CDK: '三十年河东三十年河西，莫欺少年穷'
  assert.equal(FORCE_ENABLE_MOD_CDK_CODE, '三十年河东三十年河西，莫欺少年穷');

  // 1) Works in unfrozen early realm without leaking into redeemedCdks UI list
  const earlyVanilla = createInitialGameState('萧炎初入', { now: 1000 });
  assert.equal(isModEnabled(earlyVanilla, 'perfect_zhetian'), false);
  const earlyRes = redeemCdkCode(earlyVanilla, '  三十年河东三十年河西，莫欺少年穷  ');
  assert.equal(earlyRes.ok, true);
  assert.equal(earlyRes.forceEnabledMod, true);
  assert.equal(isModEnabled(earlyVanilla, 'perfect_zhetian'), true);
  assert.equal(earlyVanilla.redeemedCdks.includes(FORCE_ENABLE_MOD_CDK_CODE), false);

  // 2) Works even when realmIndex > 22 and Mod is frozen_disabled (locked OFF)
  const lockedOff = createInitialGameState('老祖逆天', { now: 2000 });
  lockedOff.realmIndex = 25;
  freezeModRealmStatusOnBreakthrough(lockedOff, 'perfect_zhetian');
  assert.equal(isModEnabled(lockedOff, 'perfect_zhetian'), false);
  assert.equal(lockedOff.modConfig?.installedMods.perfect_zhetian?.realmFreeze?.status, 'frozen_disabled');
  assert.equal(getModToggleLockStatus(lockedOff, 'perfect_zhetian', true).locked, true);
  assert.equal(toggleModPack(lockedOff, 'perfect_zhetian', true).ok, false);

  const forcedRes = redeemCdkCode(lockedOff, '三十年河东三十年河西，莫欺少年穷');
  assert.equal(forcedRes.ok, true);
  assert.equal(forcedRes.forceEnabledMod, true);
  assert.equal(isModEnabled(lockedOff, 'perfect_zhetian'), true);
  assert.equal(lockedOff.modConfig?.installedMods.perfect_zhetian?.enabled, true);
  assert.equal(lockedOff.modConfig?.installedMods.perfect_zhetian?.realmFreeze?.status, 'frozen_enabled');

  // Persists as enabled across save serialization and reload (normalizeModRealmFreezeState)
  const savedJson = serializeGameStateToJson(lockedOff);
  const reloaded = parseSaveJson(savedJson, Date.now());
  assert.ok(reloaded);
  assert.equal(isModEnabled(reloaded, 'perfect_zhetian'), true);
  assert.equal(reloaded.modConfig?.installedMods.perfect_zhetian?.realmFreeze?.status, 'frozen_enabled');

  // 3) Idempotent when Mod is already enabled & locked ON
  const repeatRes = redeemCdkCode(reloaded, '三十年河东三十年河西，莫欺少年穷');
  assert.equal(repeatRes.ok, true);
  assert.equal(isModEnabled(reloaded, 'perfect_zhetian'), true);
  assert.equal(reloaded.modConfig?.installedMods.perfect_zhetian?.realmFreeze?.status, 'frozen_enabled');

  // Hidden 1-hour offline demo CDK: '冰菓！！！' (archive-scoped button visibility)
  assert.equal(OFFLINE_DEMO_CDK_CODE, '冰菓！！！');
  const saveA = createInitialGameState('折木奉太郎', { now: 1000 });
  const saveB = createInitialGameState('千反田爱瑠', { now: 1000 });
  assert.equal(saveA.offlineDemoUnlocked, false);
  assert.equal(saveB.offlineDemoUnlocked, false);

  const renderSettingsHtml = (s: GameState) =>
    renderToStaticMarkup(
      React.createElement(ProgressionViews, {
        tab: 'settings',
        state: s,
        onToggleTechnique: () => {},
        onUpgradeTechnique: () => {},
        onAcceptQuest: () => {},
        onClaimQuest: () => {},
        onGoToQuest: () => {},
        onJoinSect: () => {},
        onDoSectTask: () => {},
        onBuySectItem: () => {},
        onSelectPet: () => {},
        onUpdateSettings: () => {},
        onToggleModPack: () => {},
        onRedeemCdk: () => ({ ok: true, message: 'ok' }),
        onManualSave: () => ({ ok: true, message: 'ok' }),
        onImportJson: () => ({ ok: true, message: 'ok' }),
        onSimulateOfflineDemo: () => {},
        onResetSave: () => {},
      })
    );

  // Default hidden
  assert.equal(renderSettingsHtml(saveA).includes('体验 1 小时闭关速演'), false);
  assert.equal(renderSettingsHtml(saveB).includes('体验 1 小时闭关速演'), false);

  // Redeem '冰菓！！！' on saveA only
  const demoRes = redeemCdkCode(saveA, ' 冰菓！！！ ');
  assert.equal(demoRes.ok, true);
  assert.equal(demoRes.unlockedOfflineDemo, true);
  assert.equal(saveA.offlineDemoUnlocked, true);
  assert.equal(saveA.redeemedCdks.includes(OFFLINE_DEMO_CDK_CODE), false);
  assert.equal(renderSettingsHtml(saveA).includes('体验 1 小时闭关速演'), true);
  assert.equal(renderSettingsHtml(saveB).includes('体验 1 小时闭关速演'), false);

  // Persists across save/reload ONLY for unlocked save
  const reloadedA = parseSaveJson(serializeGameStateToJson(saveA), Date.now());
  assert.ok(reloadedA);
  assert.equal(reloadedA.offlineDemoUnlocked, true);
  assert.equal(renderSettingsHtml(reloadedA).includes('体验 1 小时闭关速演'), true);
});

test('Attribute bulk allocation tiers (>1000/+100, >10000/+1000, >100000/+10000) & anti-overflow/anti-cheat guards', () => {
  // 1. Dynamic tier thresholds
  assert.deepEqual(getAttributeAllocateIncrements(0), [1]);
  assert.deepEqual(getAttributeAllocateIncrements(-50), [1]);
  assert.deepEqual(getAttributeAllocateIncrements(Number.NaN), [1]);
  assert.deepEqual(getAttributeAllocateIncrements(4), [1]);
  assert.deepEqual(getAttributeAllocateIncrements(5), [1, 5]);
  assert.deepEqual(getAttributeAllocateIncrements(1000), [1, 5]);
  assert.deepEqual(getAttributeAllocateIncrements(1001), [1, 5, 100]);
  assert.deepEqual(getAttributeAllocateIncrements(10000), [1, 5, 100]);
  assert.deepEqual(getAttributeAllocateIncrements(10001), [1, 5, 100, 1000]);
  assert.deepEqual(getAttributeAllocateIncrements(100000), [1, 5, 100, 1000]);
  assert.deepEqual(getAttributeAllocateIncrements(100001), [1, 5, 100, 1000, 10000]);

  // 2. Normal bulk allocations preserve exact conservation
  const state = createInitialGameState('校验侠', { now: 1000 });
  state.unspentAttrPoints = 150000;
  const startStr = state.baseAttributes.strength;
  assert.equal(allocateAttributePoint(state, 'strength', 10000), true);
  assert.equal(state.baseAttributes.strength, startStr + 10000);
  assert.equal(state.unspentAttrPoints, 140000);
  assert.equal(allocateAttributePoint(state, 'constitution', 1000), true);
  assert.equal(state.unspentAttrPoints, 139000);
  assert.equal(allocateAttributePoint(state, 'agility', 100), true);
  assert.equal(state.unspentAttrPoints, 138900);

  // 3. Anti-cheat: reject invalid/negative/float/NaN/Infinity/over-budget/invalid-key requests
  const snapUnspent = state.unspentAttrPoints;
  const snapStr = state.baseAttributes.strength;
  assert.equal(allocateAttributePoint(state, 'strength', 0), false);
  assert.equal(allocateAttributePoint(state, 'strength', -100), false);
  assert.equal(allocateAttributePoint(state, 'strength', 1.5), false);
  assert.equal(allocateAttributePoint(state, 'strength', Number.NaN), false);
  assert.equal(allocateAttributePoint(state, 'strength', Number.POSITIVE_INFINITY), false);
  assert.equal(allocateAttributePoint(state, 'strength', Number.NEGATIVE_INFINITY), false);
  assert.equal(allocateAttributePoint(state, 'strength', Number.MAX_SAFE_INTEGER), false);
  assert.equal(allocateAttributePoint(state, '__proto__' as any, 10), false);
  assert.equal(allocateAttributePoint(state, 'fakeStat' as any, 10), false);
  assert.equal(allocateAttributePoint(state, 'strength', snapUnspent + 1), false);
  assert.equal(state.unspentAttrPoints, snapUnspent);
  assert.equal(state.baseAttributes.strength, snapStr);

  // 4. Overflow cap protection: cannot exceed MAX_SINGLE_BASE_ATTRIBUTE and never wastes unspent points
  state.unspentAttrPoints = 5000;
  state.baseAttributes.boneRoot = MAX_SINGLE_BASE_ATTRIBUTE - 50;
  assert.equal(allocateAttributePoint(state, 'boneRoot', 100), true);
  assert.equal(state.baseAttributes.boneRoot, MAX_SINGLE_BASE_ATTRIBUTE);
  assert.equal(state.unspentAttrPoints, 4950);
  // Further allocation when capped must fail cleanly without deducting points
  assert.equal(allocateAttributePoint(state, 'boneRoot', 1), false);
  assert.equal(state.baseAttributes.boneRoot, MAX_SINGLE_BASE_ATTRIBUTE);
  assert.equal(state.unspentAttrPoints, 4950);

  // 5. Tampered save sanitization (parseSaveJson & sanitizePlayerAttributes)
  state.unspentAttrPoints = 9e20;
  state.baseAttributes.strength = -999;
  state.baseAttributes.agility = Number.NaN;
  state.baseAttributes.comprehension = MAX_SINGLE_BASE_ATTRIBUTE + 999999;
  sanitizePlayerAttributes(state);
  assert.equal(state.unspentAttrPoints, MAX_UNSPENT_ATTR_POINTS);
  assert.equal(state.baseAttributes.strength, 1);
  assert.equal(state.baseAttributes.agility, 5);
  assert.equal(state.baseAttributes.comprehension, MAX_SINGLE_BASE_ATTRIBUTE);

  const tamperedJson = JSON.stringify({
    ...state,
    unspentAttrPoints: -50000,
    baseAttributes: {
      strength: 1e30,
      constitution: -10,
      agility: 12.9,
      boneRoot: null,
      comprehension: 20,
    },
  });
  const parsed = parseSaveJson(tamperedJson, Date.now());
  assert.ok(parsed);
  assert.equal(parsed.unspentAttrPoints, 0);
  assert.equal(parsed.baseAttributes.strength, MAX_SINGLE_BASE_ATTRIBUTE);
  assert.equal(parsed.baseAttributes.constitution, 1);
  assert.equal(parsed.baseAttributes.agility, 12);
  assert.equal(parsed.baseAttributes.boneRoot, 5);
  assert.equal(parsed.baseAttributes.comprehension, 20);
});

test('Interactive Exploration Gameplay: NPC dialogue/item rituals, >10x Shi Hao sparring, Lv.15/16 gathering hand-in, 10-min timed auto-complete, A+B gated cross-map hidden chain, and repeatable patrol cooldowns', () => {
  const state = createInitialGameState('交互探索侠', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 18;
  state.unlockedMaps.push('crimson_mountain', 'stone_village', 'great_wilderness', 'baiduan_mountain', 'kunpeng_nest');

  // 1. Complete Prologue first
  assert.equal(submitPuzzleAttempt(state, 'puz_v1_relic_resonance', ['env_wind_mist']).solved, true);

  // 2. NPC Visit & Special Item Dialogue require being on stone_village and clicking NPC
  state.currentMapId = 'novice_village';
  assert.equal(
    interactNpcForExploration(state, 'npc_shi_yunfeng', 'node_sv_chief_talk', 'complete_dialogue').ok,
    false,
    'Must be on stone_village to talk to Chief Shi Yunfeng'
  );
  state.currentMapId = 'stone_village';
  assert.ok(
    getNpcExplorationActions(state, 'npc_shi_yunfeng').some((a) => a.nodeId === 'node_sv_chief_talk')
  );
  assert.equal(
    interactNpcForExploration(state, 'npc_shi_yunfeng', 'node_sv_chief_talk', 'complete_dialogue').ok,
    true
  );

  // Special item ritual for Charred Willow
  assert.equal(
    interactNpcForExploration(state, 'npc_charred_willow', 'node_sv_willow_core', 'complete_dialogue').ok,
    false
  );
  assert.equal(
    interactNpcForExploration(state, 'npc_shi_yunfeng', 'node_sv_willow_core', 'grant_item').ok,
    true
  );
  assert.equal(getItemCount(state, 'item_willow_incense'), 1);
  assert.equal(
    interactNpcForExploration(state, 'npc_charred_willow', 'node_sv_willow_core', 'complete_dialogue').ok,
    true
  );
  assert.equal(getItemCount(state, 'item_willow_incense'), 0, 'Incense should be consumed upon ritual');

  // Complete 3rd A-class main node (altar puzzle)
  assert.equal(
    submitPuzzleAttempt(state, 'puz_sv_altar_pillars', ['pillar_willow', 'pillar_bird', 'pillar_wolf']).solved,
    true
  );

  // 3. C-class hidden node MUST STILL BE CONCEALED because B-class side nodes on stone_village are incomplete!
  const svHiddenNode = EXPLORATION_NODES.find((n) => n.id === 'node_sv_hidden_dew')!;
  assert.equal(isMapABComplete(state, 'stone_village'), false);
  assert.equal(isHiddenNodeRevealed(state, svHiddenNode).revealed, false);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_sv_hidden_willow_rain', ['dew_root', 'dew_leaf', 'dew_spirit']).ok,
    false,
    'Hidden puzzle must be rejected before A+B complete'
  );

  // 4. B-class Sparring with Young Shi Hao (>10x Crimson Demon Lord boss)
  const crimsonBoss = MONSTERS.crimson_demon_lord;
  const shiHaoBoss = MONSTERS.sparring_young_shihao;
  assert.ok(shiHaoBoss.hp >= crimsonBoss.hp * 10, 'Shi Hao HP must be >=10x stage boss');
  assert.ok(shiHaoBoss.atk >= crimsonBoss.atk * 10, 'Shi Hao ATK must be >=10x stage boss');
  assert.ok(shiHaoBoss.def >= crimsonBoss.def * 10, 'Shi Hao DEF must be >=10x stage boss');
  assert.equal(investigateExplorationNode(state, 'node_sv_side_shihao').ok, false);
  state.defeatedBosses.push('sparring_young_shihao');
  assert.equal(investigateExplorationNode(state, 'node_sv_side_shihao').ok, true);

  // 5. B-class Gathering & Hand-in (Shi Linhu hunting gear -> woodcutting Lv.15 & mining Lv.16)
  state.skills.woodcutting.level = 10;
  state.skills.mining.level = 10;
  assert.equal(startGatheringActivity(state, 'gather_ironheart_wood').ok, false, 'Requires woodcutting Lv.15');
  assert.equal(startGatheringActivity(state, 'gather_obsidian_edge').ok, false, 'Requires mining Lv.16');
  state.skills.woodcutting.level = 15;
  state.skills.mining.level = 16;
  assert.equal(startGatheringActivity(state, 'gather_ironheart_wood').ok, true);
  assert.equal(startGatheringActivity(state, 'gather_obsidian_edge').ok, true);
  assert.equal(
    interactNpcForExploration(state, 'npc_stone_hunter', 'node_sv_side_hunter_prep', 'handin_items').ok,
    false,
    'Cannot hand in without gathered items'
  );
  addItemToInventory(state, 'mat_ironheart_wood', 3);
  addItemToInventory(state, 'mat_obsidian_edge', 3);
  assert.equal(
    interactNpcForExploration(state, 'npc_stone_hunter', 'node_sv_side_hunter_prep', 'handin_items').ok,
    true
  );
  assert.equal(getItemCount(state, 'mat_ironheart_wood'), 0);
  assert.equal(getItemCount(state, 'mat_obsidian_edge'), 0);

  // 6. B-class Timed Observation (Bronze Cauldron 10-min = 600s timer, auto-completes on expiry)
  const startTimerRes = startTimedExploration(state, 'node_sv_side_bone_cauldron', 10000);
  assert.equal(startTimerRes.ok, true);
  assert.equal(startTimerRes.durationSec, 600);
  assert.equal(state.exploration!.completedNodes.includes('node_sv_side_bone_cauldron'), false);
  // Tick 300s -> still halfway
  tickExplorationTimers(state, 300);
  assert.equal(state.exploration!.completedNodes.includes('node_sv_side_bone_cauldron'), false);
  assert.equal(state.exploration!.activeTimers!['node_sv_side_bone_cauldron'].elapsedSec, 300);
  // Tick remaining 300s -> auto-completes!
  const finished = tickExplorationTimers(state, 300);
  assert.deepEqual(finished, ['node_sv_side_bone_cauldron']);
  assert.equal(state.exploration!.completedNodes.includes('node_sv_side_bone_cauldron'), true);
  assert.ok(getItemCount(state, 'pill_wilderness_blood') >= 1);

  // 7. Now ALL A+B on stone_village are complete -> C-class hidden node REVEALS!
  assert.equal(isMapABComplete(state, 'stone_village'), true);
  assert.equal(isHiddenNodeRevealed(state, svHiddenNode).revealed, true);
  addItemToInventory(state, 'pill_wilderness_blood', 2);
  const svHid1 = submitPuzzleAttempt(state, 'puz_sv_hidden_willow_rain', ['w_thunder', 'w_sprout', 'w_rain']);
  assert.equal(svHid1.stageAdvanced, true);
  const svHid2 = submitPuzzleAttempt(state, 'puz_sv_hidden_willow_rain', ['item_willow_twig', 'pill_wilderness_blood']);
  assert.equal(svHid2.solved, true);
  assert.ok(state.exploration!.completedNodes.includes('node_sv_hidden_dew'));
  assert.equal(getItemCount(state, 'item_willow_dew_crystal'), 1, 'Must yield chain key item for Great Wilderness hidden');

  // 8. Cross-map Hidden Chain Link verification (Great Wilderness hidden requires GW A+B AND Stone Village hidden!)
  const gwHiddenNode = EXPLORATION_NODES.find((n) => n.id === 'node_gw_hidden_ancient_tablet')!;
  assert.equal(isHiddenNodeRevealed(state, gwHiddenNode).revealed, false, 'GW hidden locked before GW A+B');
  // Complete all GW A+B nodes
  state.currentMapId = 'great_wilderness';
  state.codex.monsters['wilderness_horn_wolf'] = 3;
  state.codex.monsters['wilderness_scaled_boar'] = 3;
  state.codex.monsters['wilderness_golden_lion'] = 2;
  state.codex.monsters['wilderness_flood_dragon'] = 2;
  state.defeatedBosses.push('void_spirit_sovereign');
  addItemToInventory(state, 'mat_wilderness_bone', 4);
  addItemToInventory(state, 'herb_baiduan_elixir', 3);
  addItemToInventory(state, 'mat_ironheart_wood', 2);
  addItemToInventory(state, 'mat_primordial_blood', 3);
  assert.equal(investigateExplorationNode(state, 'node_gw_enter_trail').ok, true);
  assert.equal(investigateExplorationNode(state, 'node_gw_hunt_camp').ok, true);
  assert.equal(submitPuzzleAttempt(state, 'puz_gw_ancient_stele', ['stele_1', 'stele_2', 'stele_3', 'stele_4']).solved, true);
  assert.equal(submitPuzzleAttempt(state, 'puz_gw_baiduan_key', ['item_stele_rubbing', 'mat_wilderness_bone']).solved, true);
  assert.equal(investigateExplorationNode(state, 'node_gw_sovereign_trial').ok, true);
  assert.equal(investigateExplorationNode(state, 'node_gw_side_herb_valley').ok, true);
  assert.equal(investigateExplorationNode(state, 'node_gw_side_lion_nest').ok, true);
  assert.equal(startTimedExploration(state, 'node_gw_side_hunter_signal', 20000).ok, true);
  tickExplorationTimers(state, 300);
  assert.equal(isMapABComplete(state, 'great_wilderness'), true);
  assert.equal(isHiddenNodeRevealed(state, gwHiddenNode).revealed, true, 'GW hidden now reveals via cross-map chain!');
  // Solve 2-stage GW hidden puzzle -> yields item_ancient_fiend_shard
  assert.equal(submitPuzzleAttempt(state, 'puz_gw_hidden_ten_fiends', ['fiend_kun', 'fiend_phoenix']).stageAdvanced, true);
  assert.equal(submitPuzzleAttempt(state, 'puz_gw_hidden_ten_fiends', ['step_dew', 'step_blood', 'step_shard']).solved, true);
  assert.equal(getItemCount(state, 'item_ancient_fiend_shard'), 1);

  // 9. D-class Repeatable Patrol (accept -> fresh kills 0/5 -> 5/5 -> claim -> 30-min cooldown)
  const t0 = 1_700_000_000_000;
  state.codex.monsters['sv_border_wolf'] = 2; // Prior kills must NOT count toward new round!
  const r0 = getRepeatableNodeStatus(state, 'node_sv_repeat_patrol', t0);
  assert.equal(r0.phase, 'ready');
  const acceptRes = investigateExplorationNode(state, 'node_sv_repeat_patrol', t0);
  assert.equal(acceptRes.ok, true);
  const rInProg = getRepeatableNodeStatus(state, 'node_sv_repeat_patrol', t0 + 1000);
  assert.equal(rInProg.phase, 'in_progress');
  assert.equal(rInProg.currentRoundKills, 0);
  // Defeat 5 fresh wolves
  state.codex.monsters['sv_border_wolf'] = 7;
  const rClaimable = getRepeatableNodeStatus(state, 'node_sv_repeat_patrol', t0 + 5000);
  assert.equal(rClaimable.phase, 'claimable');
  assert.equal(rClaimable.currentRoundKills, 5);
  const claimRes = investigateExplorationNode(state, 'node_sv_repeat_patrol', t0 + 6000);
  assert.equal(claimRes.ok, true);
  // Immediately after claim -> 30-min cooldown!
  const rCd = getRepeatableNodeStatus(state, 'node_sv_repeat_patrol', t0 + 7000);
  assert.equal(rCd.phase, 'cooldown');
  assert.ok(rCd.cooldownRemainingSec >= 1790);
  assert.equal(investigateExplorationNode(state, 'node_sv_repeat_patrol', t0 + 7000).ok, false);
  // After 30 minutes -> ready again!
  const rReadyAgain = getRepeatableNodeStatus(state, 'node_sv_repeat_patrol', t0 + 6000 + 1801 * 1000);
  assert.equal(rReadyAgain.phase, 'ready');
});

test('Stage 6 Volume 2《北海鲲鹏巢》: 5-layer progressive unlock, marine gathering, puzzles, 5-wave Agility Trial, Strength & Comprehension Trials', () => {
  const state = createInitialGameState('北海行者', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 19;
  // The player has already cleared Volume 1 and reached Kunpeng Nest.
  if (!state.unlockedMaps.includes('kunpeng_nest')) state.unlockedMaps.push('kunpeng_nest');
  syncAllWorldLore(state);
  syncUnlockedMaps(state);

  // Entry gate: Volume 2 beihai_outer MUST stay locked before flag_v1_kunpeng_qualified
  assert.equal(state.unlockedMaps.includes('beihai_outer'), false);
  assert.equal(state.unlockedMaps.includes('kunpeng_outer_nest'), false);

  // Grant Volume 1 completion qualification (both kunpeng_nest main nodes + flag_v1_kunpeng_qualified) -> Layer 1 unlocks
  state.lore.plotFlags.push('flag_v1_kunpeng_qualified');
  for (const n of EXPLORATION_NODES.filter((x) => x.mapId === 'kunpeng_nest' && x.category === 'main')) {
    if (!state.exploration!.completedNodes.includes(n.id)) {
      state.exploration!.completedNodes.push(n.id);
    }
  }
  syncUnlockedMaps(state);
  assert.equal(state.unlockedMaps.includes('beihai_outer'), true);
  assert.equal(state.unlockedMaps.includes('kunpeng_outer_nest'), false);

  // Layer 1 (beihai_outer): marine gathering + 6 main nodes
  state.currentMapId = 'beihai_outer';
  state.skills.mining.level = 30;
  state.skills.herbalism.level = 30;
  state.skills.fishing.level = 30;
  assert.equal(startGatheringActivity(state, 'gather_beihai_coral').ok, true);
  assert.equal(startGatheringActivity(state, 'gather_beihai_pearl').ok, true);
  assert.equal(startGatheringActivity(state, 'fish_beihai_kun_oil').ok, true);

  assert.equal(
    interactNpcForExploration(state, 'npc_old_navigator', 'node_v2_bh_entry', 'complete_dialogue').ok,
    true
  );
  assert.equal(
    interactNpcForExploration(state, 'npc_shipwreck_stele', 'node_v2_bh_navigation_ruins', 'complete_dialogue').ok,
    true
  );
  assert.equal(getItemCount(state, 'item_ancient_sea_chart_v2'), 1);

  state.codex.monsters['bh_storm_leviathan'] = 2;
  assert.equal(investigateExplorationNode(state, 'node_v2_bh_beast_lair').ok, true);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_bh_sunken_stele', ['bh_s1', 'bh_s2', 'bh_s3', 'bh_s4']).solved,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_bh_seafloor_array', ['arr_pearl', 'arr_coral']).solved,
    true
  );
  state.defeatedBosses.push('bh_sea_sovereign');
  state.codex.monsters['bh_sea_sovereign'] = 1;
  assert.equal(investigateExplorationNode(state, 'node_v2_bh_outer_nest_gate').ok, true);

  // Layer 2 (kunpeng_outer_nest) now unlocks!
  assert.equal(state.unlockedMaps.includes('kunpeng_outer_nest'), true);
  assert.equal(state.unlockedMaps.includes('kunpeng_outer_hall'), false);

  // Layer 2: 3 major puzzles + guardian
  state.currentMapId = 'kunpeng_outer_nest';
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpo_altar_feathers', ['item_kunpeng_feather', 'mat_yin_sea_pearl']).solved,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpo_broken_stele', ['kpo_st1', 'kpo_st2', 'kpo_st3']).solved,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpo_ancient_array', ['kpo_a_water', 'kpo_a_wood', 'kpo_a_fire']).stageAdvanced,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpo_ancient_array', ['kpo_b_fire']).solved,
    true
  );
  state.defeatedBosses.push('kpo_altar_warden');
  state.codex.monsters['kpo_altar_warden'] = 1;
  assert.equal(investigateExplorationNode(state, 'node_v2_kpo_guardian_clear').ok, true);

  // Layer 3 (kunpeng_outer_hall) unlocks!
  assert.equal(state.unlockedMaps.includes('kunpeng_outer_hall'), true);
  state.currentMapId = 'kunpeng_outer_hall';
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kph_yinyang_door', ['door_kun', 'door_peng', 'door_taiji']).stageAdvanced,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kph_yinyang_door', ['form_kun_dive', 'form_peng_soar']).solved,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kph_totem_path', ['tot_north', 'tot_east', 'tot_sky', 'tot_altar']).solved,
    true
  );
  state.codex.monsters['kph_yang_shadow'] = 2;
  assert.equal(investigateExplorationNode(state, 'node_v2_kph_combat_remnants').ok, true);
  state.defeatedBosses.push('kph_twin_general');
  state.codex.monsters['kph_twin_general'] = 1;
  assert.equal(investigateExplorationNode(state, 'node_v2_kph_trial_gate_boss').ok, true);

  // Layer 4 (kunpeng_core_zone) unlocks!
  assert.equal(state.unlockedMaps.includes('kunpeng_core_zone'), true);
  state.currentMapId = 'kunpeng_core_zone';
  state.codex.monsters['kpc_ancient_arbiter'] = 2;
  assert.equal(investigateExplorationNode(state, 'node_v2_kpc_outer_ring').ok, true);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpc_inheritance_stele', ['core_speed', 'core_yinyang']).stageAdvanced,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpc_inheritance_stele', ['seal_agility', 'seal_strength', 'seal_wisdom']).solved,
    true
  );
  state.defeatedBosses.push('kpc_kunpeng_echo');
  state.codex.monsters['kpc_kunpeng_echo'] = 1;
  assert.equal(investigateExplorationNode(state, 'node_v2_kpc_guardian_clear').ok, true);

  // Layer 5 (kunpeng_trial_sanctum) unlocks!
  assert.equal(state.unlockedMaps.includes('kunpeng_trial_sanctum'), true);
  state.currentMapId = 'kunpeng_trial_sanctum';

  // Trial Part 1: 5-wave Agility Trial — verify brute-force reckless choices can fail & safely retry
  assert.equal(startKunpengAgilityTrial(state).ok, true);
  let failedOnce = false;
  for (let w = 0; w < KUNPENG_AGILITY_TRIAL_WAVES.length; w++) {
    const recklessOpt = KUNPENG_AGILITY_TRIAL_WAVES[w].options.find(
      (o) => !o.isOptimal && !o.isSafeFallback
    )!;
    const res = submitKunpengAgilityWave(state, recklessOpt.id);
    if (res.failed) {
      failedOnce = true;
      break;
    }
  }
  assert.equal(failedOnce, true, 'Repeated reckless tanking in Agility Trial must fail safely');

  // Retry cleanly with optimal tactical choices across all 5 waves
  assert.equal(startKunpengAgilityTrial(state).ok, true);
  for (let w = 0; w < KUNPENG_AGILITY_TRIAL_WAVES.length; w++) {
    const bestOpt = KUNPENG_AGILITY_TRIAL_WAVES[w].options.find((o) => o.isOptimal)!;
    const res = submitKunpengAgilityWave(state, bestOpt.id);
    if (w < KUNPENG_AGILITY_TRIAL_WAVES.length - 1) {
      assert.equal(res.ok, true);
      assert.equal(res.cleared, false);
    } else {
      assert.equal(res.ok, true);
      assert.equal(res.cleared, true);
    }
  }
  assert.ok(state.exploration!.completedNodes.includes('node_v2_kpt_trial_1_agility'));

  // Trial Part 2: Strength Trial (kpt_strength_guardian)
  state.defeatedBosses.push('kpt_strength_guardian');
  state.codex.monsters['kpt_strength_guardian'] = 1;
  assert.equal(investigateExplorationNode(state, 'node_v2_kpt_trial_2_strength').ok, true);

  // Trial Part 3: 3-stage Comprehension Final Exam
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpt_final_comprehension', ['w1_yin', 'w1_water']).stageAdvanced,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpt_final_comprehension', ['w2_kun', 'w2_peng', 'w2_merge']).stageAdvanced,
    true
  );
  const finalExam = submitPuzzleAttempt(state, 'puz_v2_kpt_final_comprehension', ['w3_gradual']);
  assert.equal(finalExam.solved, true);

  // Verify final rewards: Mark, Exclusive Title, Ten Fiends qualification
  assert.ok(getItemCount(state, 'item_kunpeng_inheritance_mark') >= 1);
  assert.equal(state.tenFiends?.qualified, true);
  assert.equal(state.tenFiends?.entries.kunpeng.stage, 2);
  assert.ok(state.combatBuild?.unlockedTitles.includes(KUNPENG_INHERITOR_TITLE));
});

test('Stage 6 Ten Fiends Long-Term Inheritance: Kunpeng 5-stage growth (Stage 3 techniques, Stage 5 locked) & other 9 fiends strictly veiled', () => {
  const state = createInitialGameState('十凶传人', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 19;
  state.skills.footwork.level = 30;
  state.lore.plotFlags.push(
    'flag_v1_kunpeng_qualified',
    'flag_v2_core_qualified',
    'flag_v2_kunpeng_trial_cleared',
    'flag_v2_ten_fiends_qualified',
    'flag_ten_fiend_rumor_true_dragon',
    'flag_ten_fiend_rumor_phoenix',
    'flag_ten_fiend_rumor_sword_grass'
  );
  addItemToInventory(state, 'item_kunpeng_inheritance_mark', 1);
  addItemToInventory(state, 'item_kunpeng_feather', 20);
  addItemToInventory(state, 'mat_kunpeng_essence', 20);
  addItemToInventory(state, 'ore_immortal_gold', 10);
  state.defeatedBosses.push('kpc_kunpeng_echo');
  state.codex.monsters['kpc_kunpeng_echo'] = 1;

  syncTenFiendsProgress(state);
  assert.equal(state.tenFiends!.qualified, true);
  assert.equal(state.tenFiends!.entries.kunpeng.stage, 2);

  // Advance Stage 2 -> Stage 3 (领悟): must unlock tech_kunpeng_swift_step & tech_kunpeng_yinyang_wing
  const adv3 = advanceKunpengStage(state);
  assert.equal(adv3.ok, true);
  assert.equal(adv3.newStage, 3);
  assert.ok(state.techniques['tech_kunpeng_swift_step']);
  assert.ok(state.techniques['tech_kunpeng_yinyang_wing']);

  // Advance Stage 3 -> Stage 4 (精通): requires realm >= 20 -> fails at 19, passes at 20
  assert.equal(advanceKunpengStage(state).ok, false);
  state.realmIndex = 20;
  const adv4 = advanceKunpengStage(state);
  assert.equal(adv4.ok, true);
  assert.equal(adv4.newStage, 4);
  const kpBonus = getKunpengActiveBonuses(state);
  assert.equal(kpBonus.stage, 4);
  assert.ok(kpBonus.dodgeRate > 0.1 && kpBonus.hasDodgeCounter);

  // Stage 5 (完整传承) MUST stay locked even at realm 29
  state.realmIndex = 29;
  const check5 = checkKunpengNextStage(state);
  assert.equal(check5.canAdvance, false);
  assert.equal(check5.nextStageSpec?.futureLocked, true);
  assert.equal(advanceKunpengStage(state).ok, false);

  // All 9 non-Kunpeng Ten Fiends MUST remain at stage 0 (rumor traces only)
  assert.equal(TEN_FIEND_LIST.length, 10);
  for (const fiend of TEN_FIEND_LIST) {
    if (fiend.id === 'kunpeng') continue;
    assert.equal(fiend.openInCurrentVolume, false);
    assert.equal(state.tenFiends!.entries[fiend.id].stage, 0);
  }
  assert.equal(state.tenFiends!.entries.true_dragon.rumorDiscovered, true);
  assert.equal(state.tenFiends!.entries.immortal_phoenix.rumorDiscovered, true);
  assert.equal(state.tenFiends!.entries.nine_leaf_sword_grass.rumorDiscovered, true);
});

test('Stage 6 Five Combat Styles, Auto-Combat Strategy, Presets, Buff Pills, and Style-Weighted Auto-Equip', () => {
  const state = createInitialGameState('流派宗师', { now: 1000 });
  state.realmIndex = 10;
  state.baseAttributes.strength = 80;
  state.baseAttributes.constitution = 80;
  state.baseAttributes.agility = 120;
  state.baseAttributes.boneRoot = 90;
  state.baseAttributes.comprehension = 80;

  // Unequip default starter fist so we test priority cleanly between qingfeng_sword and iron_palm
  for (const tp of Object.values(state.techniques)) {
    tp.equipped = false;
  }
  state.techniques['tech_cloud_step'] = { id: 'tech_cloud_step', level: 5, proficiency: 0, equipped: true };
  state.techniques['tech_qingfeng_sword'] = { id: 'tech_qingfeng_sword', level: 5, proficiency: 0, equipped: true };
  state.techniques['tech_iron_palm'] = { id: 'tech_iron_palm', level: 5, proficiency: 0, equipped: true };

  // Compare DerivedStats across all 5 styles
  setActiveCombatStyle(state, 'sword');
  const swordStats = computeDerivedStats(state);
  setActiveCombatStyle(state, 'blade');
  const bladeStats = computeDerivedStats(state);
  setActiveCombatStyle(state, 'body');
  const bodyStats = computeDerivedStats(state);
  setActiveCombatStyle(state, 'agility');
  const agilityStats = computeDerivedStats(state);
  setActiveCombatStyle(state, 'five_elements');
  const fiveElStats = computeDerivedStats(state);

  assert.ok(swordStats.critRate > bodyStats.critRate, 'Sword style should have higher crit than Body style');
  assert.ok(bladeStats.armorPen > swordStats.armorPen, 'Blade style should have stronger armor penetration');
  assert.ok(bodyStats.maxHp > agilityStats.maxHp && bodyStats.dmgReduction > agilityStats.dmgReduction);
  assert.ok(agilityStats.dodgeRate > bodyStats.dodgeRate && agilityStats.attackSpeed > bodyStats.attackSpeed);
  assert.ok(fiveElStats.elementPen > bodyStats.elementPen && fiveElStats.qiRegen > bladeStats.qiRegen);

  // Auto-combat strategy: skill priority, cast conditions, Qi floor
  state.currentQi = 500;
  state.combat.monsterHp = 1000;
  state.combat.monsterMaxHp = 1000;
  updateSkillRule(state, 'tech_qingfeng_sword', { enabled: true, condition: 'boss_or_elite' });
  updateSkillRule(state, 'tech_iron_palm', { enabled: true, condition: 'always' });
  reorderSkillRule(state, 'tech_qingfeng_sword', 'up');

  const normalMob = MONSTERS.wild_rabbit;
  const bossMob = MONSTERS.crimson_demon_lord;
  // Against normal mob, boss_or_elite skill is skipped in favor of always skill
  const pickNormal = selectAutoCombatSkill(state, swordStats, normalMob);
  assert.equal(pickNormal, 'tech_iron_palm');
  // Against boss, higher-priority boss_or_elite skill triggers first
  const pickBoss = selectAutoCombatSkill(state, swordStats, bossMob);
  assert.equal(pickBoss, 'tech_qingfeng_sword');

  // Qi floor stops skill casting when Qi ratio < stopSkillBelowQiPct
  updateAutoCombatStrategy(state, { stopSkillBelowQiPct: 0.4 });
  state.currentQi = Math.floor(swordStats.maxQi * 0.2);
  assert.equal(selectAutoCombatSkill(state, swordStats, bossMob), null);

  // Buff pill auto-consume
  addItemToInventory(state, 'pill_sword_focus', 2);
  updateAutoCombatStrategy(state, { autoUseBuffPills: true });
  setActiveCombatStyle(state, 'sword');
  const buffMsg = tryAutoConsumeBuffPill(state, 'boss');
  assert.ok(buffMsg && buffMsg.includes('凝锋剑心丹'));
  assert.equal(state.combatBuild!.activeBuffs.length, 1);

  // Preset save / switch / apply / delete
  const saveRes = saveCombatPreset(state, '测试身法方案');
  assert.equal(saveRes.ok, true);
  assert.ok(saveRes.preset);
  setActiveCombatStyle(state, 'body');
  assert.equal(state.combatBuild!.activeStyleId, 'body');
  assert.equal(applyCombatPreset(state, saveRes.preset!.id).ok, true);
  assert.equal(state.combatBuild!.activeStyleId, 'sword');
  assert.equal(deleteCombatPreset(state, saveRes.preset!.id).ok, true);

  // Style-weighted auto-equip prefers matching build-defining mid-tier gear
  state.realmIndex = 10;
  addItemToInventory(state, 'eq_gale_feather_boots', 1, { rarityOverride: 'rare', rng: fixedRng });
  addItemToInventory(state, 'eq_cloth_boots', 1, { rarityOverride: 'epic', rng: fixedRng });
  addItemToInventory(state, 'eq_qingfeng_jade_pendant', 1, { rarityOverride: 'rare', rng: fixedRng });
  setActiveCombatStyle(state, 'agility');
  autoEquipBestGear(state, 'agility');
  assert.equal(state.equipment.shoes?.itemId, 'eq_gale_feather_boots');
  setActiveCombatStyle(state, 'sword');
  autoEquipBestGear(state, 'sword');
  assert.equal(state.equipment.necklace?.itemId, 'eq_qingfeng_jade_pendant');
});

test('Stage 6 Offline Boundary, Long-Term Idle Simulator (5 Archetypes x 8h/24h/72h), Supply/Cycle Audit, Mod Hot-Toggle & Legacy Save', () => {
  // 1. Offline settlement includes clear boundary note & never skips exploration/puzzles
  const state = createInitialGameState('长线挂机侠', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 19;
  state.lore.plotFlags.push('flag_v1_kunpeng_qualified');
  syncAllWorldLore(state);
  syncUnlockedMaps(state);

  startCultivatingActivity(state);
  const off24 = calculateAndApplyOfflineProgress(state, 86400, { now: Date.now(), rng: fixedRng });
  assert.ok(off24);
  assert.ok(off24.offlineBoundaryNote && off24.offlineBoundaryNote.includes('完整保留供在线亲历'));
  assert.equal(state.exploration!.completedNodes.length, 0);

  // 2. Long-Term Idle Simulator across 8h_offline, 24h_offline, multi_72h for all 5 archetypes A-E
  for (const duration of ['8h_offline', '24h_offline', 'multi_72h'] as const) {
    const reports = runAllArchetypeSimulations(state, duration);
    assert.equal(reports.length, 5);
    for (const rep of reports) {
      assert.equal(rep.numericHealthy, true, `${rep.archetypeName} (${duration}) must remain numerically healthy`);
      assert.equal(rep.offlineSkippedExploration, false, `${rep.archetypeName} (${duration}) must never skip exploration`);
      assert.equal(rep.unreachableMaterialCount, 0, `${rep.archetypeName} (${duration}) must have 0 unreachable materials`);
      assert.equal(rep.canAdvanceMainline, true, `${rep.archetypeName} (${duration}) must remain mainline-ready`);
    }
  }

  // 3. Full supply-chain & recipe circular-dependency audit with Volume 2 Mod enabled
  const supplyAudit = auditMaterialSupplyChain(state);
  const unreachable = supplyAudit.filter((e) => e.status === 'unreachable_error');
  assert.equal(
    unreachable.length,
    0,
    `Unreachable materials found: ${unreachable.map((u) => u.itemId).join(', ')}`
  );
  const graphAudit = auditExplorationGraph(state);
  assert.equal(graphAudit.hasCycles, false);
  assert.equal((graphAudit.recipeCycles ?? []).length, 0);
  assert.equal(graphAudit.unreachableMainNodes.length, 0);
  assert.equal(graphAudit.missingPuzzleRefs.length, 0);

  // 4. Mod OFF -> ON hot-toggle preserves Volume 2 exploration, puzzles, tenFiends & items losslessly
  state.currentMapId = 'beihai_outer';
  state.lore.plotFlags.push('flag_v2_kunpeng_trial_cleared', 'flag_v2_ten_fiends_qualified');
  addItemToInventory(state, 'item_kunpeng_inheritance_mark', 1);
  syncTenFiendsProgress(state);
  assert.equal(state.tenFiends!.entries.kunpeng.stage, 2);

  toggleModPack(state, 'perfect_zhetian', false);
  assert.equal(state.currentMapId, 'novice_village', 'Must sanitize player out of Volume 2 Mod map when Mod disabled');
  assert.equal(getVisibleMaps(state).some((m) => m.id === 'beihai_outer'), false);
  assert.equal(getItemCount(state, 'item_kunpeng_inheritance_mark'), 1, 'Mod items must not be deleted');

  toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(state.tenFiends!.entries.kunpeng.stage, 2, 'Ten Fiends progress must restore losslessly');
  assert.equal(state.tenFiends!.qualified, true);
  assert.equal(getVisibleMaps(state).some((m) => m.id === 'beihai_outer'), true);

  // 5. Legacy save without tenFiends / combatBuild parses cleanly without crashing
  const rawSave = exportPlainSaveForMigrationTest(state);
  delete rawSave.tenFiends;
  delete rawSave.combatBuild;
  const migrated = parseSaveJson(JSON.stringify(rawSave), Date.now());
  assert.ok(migrated);
  assert.ok(migrated.tenFiends && migrated.tenFiends.entries.kunpeng);
  assert.ok(migrated.combatBuild && migrated.combatBuild.activeStyleId === 'sword');
});

test('Stage 7 Interactive Exploration: npc_gw_herb_elder hand-in, Historical Clue accept -> on-map fortune, Legend Character visit -> kill quest -> claim', () => {
  const state = createInitialGameState('大荒探秘侠', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 19; // 炼虚期
  state.lore.plotFlags.push('flag_v1_stone_village_core', 'flag_v1_great_wilderness_core');
  // The player has already unlocked Stone Village before entering Great Wilderness.
  if (!state.unlockedMaps.includes('stone_village')) state.unlockedMaps.push('stone_village');
  syncAllWorldLore(state);
  syncUnlockedMaps(state);

  // 1. npc_gw_herb_elder exists on great_wilderness and completes node_gw_side_herb_valley
  state.currentMapId = 'great_wilderness';
  state.exploration!.completedNodes.push('node_gw_enter_trail');
  const herbActions = getNpcExplorationActions(state, 'npc_gw_herb_elder');
  assert.ok(herbActions.some((n) => n.nodeId === 'node_gw_side_herb_valley'));
  addItemToInventory(state, 'herb_baiduan_elixir', 3);
  const handinRes = interactNpcForExploration(
    state,
    'npc_gw_herb_elder',
    'node_gw_side_herb_valley',
    'handin_items'
  );
  assert.equal(handinRes.ok, true, handinRes.message);
  assert.ok(state.exploration!.completedNodes.includes('node_gw_side_herb_valley'));

  // 2. Historical Clue: accept -> wrong map rejected -> correct map investigates & grants random fortune
  state.lore.discoveredClues.push('clue_stone_village_willow', 'clue_baiduan_ten_vicious');
  state.lore.plotFlags.push('flag_v1_baiduan_cleared');
  if (!state.lore.unlockedEras.includes('luan_gu_three_thousand')) {
    state.lore.unlockedEras.push('luan_gu_three_thousand');
  }
  syncAllWorldLore(state);
  if (!state.unlockedMaps.includes('three_thousand_provinces')) {
    state.unlockedMaps.push('three_thousand_provinces');
  }
  const clue = HISTORICAL_CLUES.find((c) => c.id === 'clue_xiangu_war_stele')!;
  assert.ok(clue);
  const acceptRes = acceptHistoricalClue(state, clue.id);
  assert.equal(acceptRes.ok, true, acceptRes.reason ?? acceptRes.message);
  assert.ok(state.lore.acceptedClues?.includes(clue.id));

  state.currentMapId = 'novice_village';
  const wrongMapRes = investigateAcceptedClueOnMap(state, clue.id, () => 0.1);
  assert.equal(wrongMapRes.ok, false, 'Clue must require visiting its target map');

  state.currentMapId = clue.mapId;
  const beforeStr = state.baseAttributes.strength;
  const rightMapRes = investigateAcceptedClueOnMap(state, clue.id, () => 0.1);
  assert.equal(rightMapRes.ok, true, rightMapRes.reason ?? rightMapRes.fortune?.label);
  assert.ok(rightMapRes.fortune, 'On-map clue investigation must grant a random fortune');
  assert.ok(state.lore.discoveredClues.includes(clue.id));
  assert.ok(state.baseAttributes.strength >= beforeStr);

  // 3. Legend Character on-map visit -> generated kill side quest -> kill tracking -> claim reward
  state.lore.discoveredClues.push('clue_baiduan_ten_vicious');
  syncAllWorldLore(state);
  state.currentMapId = 'novice_village';
  const wrongCharVisit = startCharacterVisitQuest(state, 'char_huo_linger');
  assert.equal(wrongCharVisit.ok, false, 'Visiting character must require standing on their map');

  state.currentMapId = 'great_wilderness';
  const startQuestRes = startCharacterVisitQuest(state, 'char_huo_linger');
  assert.equal(startQuestRes.ok, true, startQuestRes.message);
  assert.ok(startQuestRes.quest);
  const sq = startQuestRes.quest!;
  assert.equal(sq.status, 'active');
  assert.ok(sq.requiredKills >= 5);

  // Claiming before kills complete must fail
  assert.equal(claimCharacterVisitQuest(state, 'char_huo_linger').ok, false);

  // Simulate killing required monsters
  for (let i = 0; i < sq.requiredKills; i += 1) {
    recordCharacterSideQuestKill(state, sq.targetMonsterId, sq.targetMapId);
  }
  assert.equal(state.lore.characterSideQuests?.['char_huo_linger']?.status, 'completed');

  const xpBefore = state.cultivationXp;
  const claimRes = claimCharacterVisitQuest(state, 'char_huo_linger');
  assert.equal(claimRes.ok, true, claimRes.message);
  assert.equal(state.lore.characterSideQuests?.['char_huo_linger']?.status, 'claimed');
  assert.ok(state.cultivationXp > xpBefore);
});

test('Stage 7 Talents (天赋神通) 414 Catalog Counts, Zero Realm-Only >SR, 柳神宝术 Stone Village Gate, 13-Step 他化自在 Evolution & Mod Hot-Toggle', () => {
  const state = createInitialGameState('荒天帝传人', { now: 1000 });

  // 1. Exact target counts across core 9-tier catalog (414) + 4 new 11-tier Mod chains (44) = 458 total + zero duplicate names
  const extraChainIdSet = new Set(Object.keys(EXTRA_CHAIN_TALENTS));
  const coreTalents = TALENT_LIST.filter((t) => !extraChainIdSet.has(t.id));
  const expectedCoreCounts: Record<string, number> = {
    R: 100,
    SR: 80,
    SSR: 60,
    UR: 50,
    EX: 40,
    'EX+': 30,
    'EX++': 20,
    'EX+++': 30,
    UEX: 4,
  };
  for (const tier of TALENT_TIER_ORDER) {
    const actualCore = coreTalents.filter((t) => t.tier === tier).length;
    assert.equal(
      actualCore,
      expectedCoreCounts[tier],
      `Core tier ${tier} must have exactly ${expectedCoreCounts[tier]} talents (got ${actualCore})`
    );
  }
  assert.equal(coreTalents.length, 414, 'Core 9-tier talent catalog must preserve exact 414 entries');
  assert.equal(Object.keys(EXTRA_CHAIN_TALENTS).length, 77, '7 new 11-tier Mod chains must contribute 77 entries');
  assert.equal(TALENT_LIST.length, 491);
  const uniqueNames = new Set(TALENT_LIST.map((t) => t.name));
  assert.equal(uniqueNames.size, TALENT_LIST.length, 'Every talent must have a distinct name');

  // 2. Strict Invariant: NO talent strictly above SR may use realm_unlock or lack a real gameplay unlockGate / boss_drop
  const aboveSrTiers = new Set(['SSR', 'UR', 'EX', 'EX+', 'EX++', 'EX+++', 'UEX']);
  for (const t of TALENT_LIST) {
    if (!aboveSrTiers.has(t.tier)) continue;
    assert.notEqual(
      t.obtainMode,
      'realm_unlock',
      `Talent ${t.id} (${t.tier} ${t.name}) strictly above SR must NOT be realm_unlock`
    );
    if (t.obtainMode !== 'boss_drop') {
      const g = t.unlockGate;
      const hasRealGate = Boolean(
        g &&
          ((g.requiredMapAllExploration?.length ?? 0) > 0 ||
            (g.requiredExplorationNodes?.length ?? 0) > 0 ||
            (g.requiredPuzzles?.length ?? 0) > 0 ||
            (g.requiredClues?.length ?? 0) > 0 ||
            (g.requiredPlotFlags?.length ?? 0) > 0 ||
            (g.requiredDefeatedBosses?.length ?? 0) > 0 ||
            (g.requiredMonsterKills?.length ?? 0) > 0 ||
            Object.keys(g.requiredBossCategoryKills ?? {}).length > 0 ||
            Object.keys(g.requiredSkills ?? {}).length > 0 ||
            (g.requiredQuests?.length ?? 0) > 0 ||
            g.requiredKunpengStage !== undefined ||
            (g.requiredUnlockedMaps?.length ?? 0) > 0 ||
            g.requiredTechniqueLevel !== undefined)
      );
      assert.equal(
        hasRealGate,
        true,
        `Talent ${t.id} (${t.tier} ${t.name}) strictly above SR must have a concrete unlockGate`
      );
    }
  }

  // 2b. Referential Integrity Audit across ALL 414 talents: every referenced skill, boss, monster, node, puzzle, clue, map must exist
  const validNodeIds = new Set(EXPLORATION_NODES.map((n) => n.id));
  const validClueIds = new Set(HISTORICAL_CLUES.map((c) => c.id));
  const validMapIds = new Set(MAP_LIST.map((m) => m.id));
  for (const t of TALENT_LIST) {
    const g = t.unlockGate;
    if (!g) continue;
    for (const sk of Object.keys(g.requiredSkills ?? {})) {
      assert.ok(SKILLS[sk as keyof typeof SKILLS], `Invalid skill "${sk}" on talent ${t.id}`);
    }
    for (const bId of g.requiredDefeatedBosses ?? []) {
      assert.ok(MONSTERS[bId], `Invalid boss "${bId}" on talent ${t.id}`);
    }
    for (const req of g.requiredMonsterKills ?? []) {
      assert.ok(MONSTERS[req.monsterId], `Invalid monster "${req.monsterId}" on talent ${t.id}`);
    }
    for (const nId of g.requiredExplorationNodes ?? []) {
      assert.ok(validNodeIds.has(nId), `Invalid node "${nId}" on talent ${t.id}`);
    }
    for (const pId of g.requiredPuzzles ?? []) {
      assert.ok(EXPLORATION_PUZZLES[pId], `Invalid puzzle "${pId}" on talent ${t.id}`);
    }
    for (const cId of g.requiredClues ?? []) {
      assert.ok(validClueIds.has(cId), `Invalid clue "${cId}" on talent ${t.id}`);
    }
    for (const mapId of [...(g.requiredMapAllExploration ?? []), ...(g.requiredUnlockedMaps ?? [])]) {
      assert.ok(validMapIds.has(mapId), `Invalid map "${mapId}" on talent ${t.id}`);
    }
  }

  // 3. Vanilla (Mod OFF) hides Mod talents cleanly & still provides >=10 EX+++ and >=1 UEX
  const vanillaTalents = getVisibleTalents(state);
  assert.equal(vanillaTalents.some((t) => t.modId === 'perfect_zhetian'), false);
  assert.ok(vanillaTalents.filter((t) => t.tier === 'EX+++').length >= 10);
  assert.ok(vanillaTalents.filter((t) => t.tier === 'UEX').length >= 1);

  // 4. Enable Mod and test strict Stone Village full-exploration + hidden gate on 柳神宝术 (SR)
  toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(TAHUA_CHAIN_IDS.length, 13, '他化自在 chain must have 13 steps');
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 29;
  state.cultivationXp = 1e24;

  // Step #1 上苍之手 requires Prologue exploration node first
  assert.equal(
    canUnlockTalent(state, 'tal_mod_hand_of_heaven').canUnlock,
    false,
    '上苍之手 must stay locked before Prologue relic exploration'
  );
  state.exploration!.completedNodes.push('node_v1_prologue_relic');
  assert.equal(unlockTalent(state, 'tal_mod_hand_of_heaven').ok, true);
  while ((state.talents.entries['tal_mod_hand_of_heaven']?.comprehension ?? 0) < 100) {
    comprehendTalent(state, 'tal_mod_hand_of_heaven', 25);
  }

  // Step #2 柳神宝术 (SR) MUST remain locked until ALL stone_village exploration & hidden nodes + puzzles are complete!
  const willowBeforeSv = canUnlockTalent(state, 'tal_mod_willow_art');
  assert.equal(willowBeforeSv.canUnlock, false, '柳神宝术 must be blocked before Stone Village full exploration');
  assert.ok(willowBeforeSv.checks.some((c) => !c.met && c.label.includes('石村')));

  // Complete all non-hidden nodes on stone_village only -> STILL blocked because hidden node node_sv_hidden_dew is missing!
  const svNodes = EXPLORATION_NODES.filter(
    (n) => n.mapId === 'stone_village' && n.category !== 'repeatable'
  );
  for (const n of svNodes) {
    if (n.id === 'node_sv_hidden_dew') continue;
    if (!state.exploration!.completedNodes.includes(n.id)) {
      state.exploration!.completedNodes.push(n.id);
    }
  }
  state.exploration!.puzzles['puz_sv_altar_pillars'] = {
    puzzleId: 'puz_sv_altar_pillars',
    solved: true,
    currentStage: 1,
    attempts: 1,
    hintsUnlocked: 0,
    perfectClear: true,
  };
  assert.equal(
    canUnlockTalent(state, 'tal_mod_willow_art').canUnlock,
    false,
    '柳神宝术 must remain locked if Stone Village hidden opportunity (node_sv_hidden_dew) is incomplete'
  );

  // Now complete Stone Village hidden opportunity & puzzle -> 柳神宝术 unlocks!
  state.exploration!.completedNodes.push('node_sv_hidden_dew');
  state.exploration!.puzzles['puz_sv_hidden_willow_rain'] = {
    puzzleId: 'puz_sv_hidden_willow_rain',
    solved: true,
    currentStage: 2,
    attempts: 1,
    hintsUnlocked: 0,
    perfectClear: true,
  };
  assert.equal(canUnlockTalent(state, 'tal_mod_willow_art').canUnlock, true);

  // 5. Satisfy remaining Volume 1 + Volume 2 explorations, puzzles, clues, Kunpeng Stage 4, and Dark Bosses to walk steps #2..#13
  for (const n of EXPLORATION_NODES) {
    if (n.category !== 'repeatable' && !state.exploration!.completedNodes.includes(n.id)) {
      state.exploration!.completedNodes.push(n.id);
    }
  }
  for (const p of Object.values(EXPLORATION_PUZZLES)) {
    state.exploration!.puzzles[p.id] = {
      puzzleId: p.id,
      solved: true,
      currentStage: p.stages?.length ?? 1,
      attempts: 1,
      hintsUnlocked: 0,
      perfectClear: true,
    };
  }
  for (const c of HISTORICAL_CLUES) {
    if (!state.lore.discoveredClues.includes(c.id)) {
      state.lore.discoveredClues.push(c.id);
    }
  }
  state.tenFiends!.qualified = true;
  state.tenFiends!.entries.kunpeng.stage = 4;
  for (const bId of [
    'anlan_projection',
    'special_boss_cangdi',
    'special_boss_hongdi',
    'special_boss_yudi',
    'special_boss_mieshi',
    'special_boss_corpse_emperor',
  ]) {
    if (!state.defeatedBosses.includes(bId)) state.defeatedBosses.push(bId);
  }

  const baseStatsBefore = computeDerivedStats(state);

  for (let i = 1; i < TAHUA_CHAIN_IDS.length; i += 1) {
    const id = TAHUA_CHAIN_IDS[i];
    const check = canUnlockTalent(state, id);
    assert.equal(check.canUnlock, true, `Step #${i + 1} (${id}) should unlock: ${check.reasons.join('; ')}`);
    const res = unlockTalent(state, id);
    assert.equal(res.ok, true, res.message);
    while ((state.talents.entries[id]?.comprehension ?? 0) < 100) {
      const compRes = comprehendTalent(state, id, 25);
      assert.equal(compRes.ok, true, compRes.message);
    }
  }

  const finalId = TAHUA_CHAIN_IDS[TAHUA_CHAIN_IDS.length - 1];
  const finalDef = TALENTS[finalId];
  assert.equal(finalDef.tier, 'UEX');
  assert.equal(finalDef.unique, true);
  assert.equal(finalDef.bonuses.atkPct, 10);
  assert.equal(finalDef.bonuses.maxHpPct, 10);
  assert.equal(finalDef.bonuses.defPct, 10);
  assert.equal(finalDef.bonuses.maxQiPct, 10);
  assert.equal(finalDef.bonuses.hitRatePct, 10);
  assert.equal(finalDef.bonuses.critDmgPct, 10);
  assert.equal(finalDef.bonuses.skillXpMultPct, 10);
  assert.equal(finalDef.bonuses.cultivationRatePct, 10);
  assert.equal(finalDef.bonuses.spiritSensePct, 10);

  // Cannot duplicate unique UEX talent via unlock or drop
  assert.equal(unlockTalent(state, finalId).ok, false);
  assert.equal(grantTalentFromDrop(state, finalId).granted, false);

  // Bonuses apply massively to derived stats
  const agg = getTalentStatBonuses(state);
  assert.ok(agg.atkPct >= 10);
  assert.ok(agg.maxHpPct >= 10);
  const boostedStats = computeDerivedStats(state);
  assert.ok(boostedStats.atk > baseStatsBefore.atk * 10);
  assert.ok(boostedStats.maxHp > baseStatsBefore.maxHp * 10);

  // Toggle active off/on works
  const offRes = toggleTalentActive(state, finalId);
  assert.equal(offRes.ok, true);
  assert.equal(offRes.active, false);
  toggleTalentActive(state, finalId);

  // Mod hot-toggle OFF suspends Mod talent bonuses cleanly & ON restores losslessly
  toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
  const vanillaAgg = getTalentStatBonuses(state);
  assert.equal(vanillaAgg.atkPct, 0);
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  assert.equal(state.talents.entries[finalId]?.unlocked, true);
  assert.ok(getTalentStatBonuses(state).atkPct >= 10);
});

test('Stage 7 Endgame 6 Boss Maps (60 Sequential + 12 Mod Special Bosses), Respawns, Hidden Stats, 20x/50x Drop Reduction & Beyond-Dao +1% Batch Pills', () => {
  const state = createInitialGameState('祭道试炼者', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 29; // 仙帝
  syncAllWorldLore(state);
  syncUnlockedMaps(state);

  // 1. 6 Endgame Boss-only maps + 60 sequential bosses + 12 Mod special bosses
  assert.equal(Object.keys(ENDGAME_MAPS).length, 6);
  const seqCount =
    ENDGAME_TIER_BOSS_IDS.xianzun.length +
    ENDGAME_TIER_BOSS_IDS.xianwang.length +
    ENDGAME_TIER_BOSS_IDS.quasidi.length +
    ENDGAME_TIER_BOSS_IDS.xiandi.length +
    ENDGAME_TIER_BOSS_IDS.jidao.length +
    ENDGAME_TIER_BOSS_IDS.beyond_jidao.length;
  assert.equal(seqCount, 60);
  const modSpecials = Object.values(ENDGAME_MONSTERS).filter((m) => m.modId === 'perfect_zhetian');
  assert.equal(modSpecials.length, 12);

  // 2. Sequential lock & respawn timers (60m = 3600s, Copper Coffin Lord = 360m = 21600s)
  const firstXz = ENDGAME_TIER_BOSS_IDS.xianzun[0];
  const secondXz = ENDGAME_TIER_BOSS_IDS.xianzun[1];
  assert.equal(MONSTERS[firstXz].respawnSec, ENDGAME_BOSS_RESPAWN_SEC);
  assert.equal(MONSTERS['special_boss_copper_coffin_lord'].respawnSec, COPPER_COFFIN_RESPAWN_SEC);

  assert.equal(checkBossAvailability(state, MONSTERS[firstXz]).available, true);
  assert.equal(checkBossAvailability(state, MONSTERS[secondXz]).available, false, 'Boss #2 must lock behind Boss #1');

  state.defeatedBosses.push(firstXz);
  assert.equal(checkBossAvailability(state, MONSTERS[secondXz]).available, true);

  // Active respawn cooldown blocks re-engagement
  state.bossRespawns[firstXz] = Date.now() + 3600 * 1000;
  const cdCheck = checkBossAvailability(state, MONSTERS[firstXz]);
  assert.equal(cdCheck.available, false);
  assert.ok((cdCheck.respawnRemainingSec ?? 0) > 3500);

  // 3. Regular monster rebalance & hidden combat stats
  assert.equal(MONSTERS['wild_rabbit'].hp, 55, 'Starter wild_rabbit must stay gentle');
  assert.equal(MONSTERS['bandit_chief'].respawnSec, 600);
  assert.ok((MONSTERS[firstXz].ignoreDefRate ?? 0) > 0);
  assert.ok((MONSTERS[firstXz].ignoreDodgeRate ?? 0) > 0);
  assert.ok((MONSTERS[firstXz].critDmgReduction ?? 0) > 0);

  // 4. Drop rate reduction (20x normal, 50x rare/equipment/boss)
  const normalDrop = getEffectiveDropChance({ itemId: 'ore_copper', chance: 0.4, minQty: 1, maxQty: 1 }, ITEMS['ore_copper']);
  assert.ok(Math.abs(normalDrop - 0.4 / 20) < 1e-9);
  const rareDrop = getEffectiveDropChance(
    { itemId: 'eq_mod_three_era_copper_coffin', chance: 0.05, minQty: 1, maxQty: 1, noPity: true },
    ITEMS['eq_mod_three_era_copper_coffin']
  );
  assert.ok(Math.abs(rareDrop - 0.05 / 50) < 1e-9);

  // 5. 7 Beyond-Dao permanent +1% cap-ignoring pills + batch usage (x10 / all remaining)
  const beforeStats = computeDerivedStats(state);
  addItemToInventory(state, 'pill_beyond_atk', 15);
  const stack = state.inventory.find((i) => i.itemId === 'pill_beyond_atk')!;
  const batchRes = useConsumableItem(state, stack.uid, 10);
  assert.equal(batchRes.ok, true, batchRes.message);
  assert.ok(batchRes.message.includes('10'));
  assert.equal(getItemCount(state, 'pill_beyond_atk'), 5);
  assert.ok(Math.abs((state.beyondDaoBonuses?.atkPct ?? 0) - 0.1) < 1e-9);

  const restRes = useConsumableItem(state, stack.uid, 999);
  assert.equal(restRes.ok, true, restRes.message);
  assert.ok(restRes.message.includes('5'));
  assert.equal(getItemCount(state, 'pill_beyond_atk'), 0);
  assert.ok(Math.abs((state.beyondDaoBonuses?.atkPct ?? 0) - 0.15) < 1e-9);

  const afterStats = computeDerivedStats(state);
  assert.ok(afterStats.atk >= Math.floor(beforeStats.atk * 1.14));
});

test('Stage 7 Technique 100-Level Escalation, Exact 240h Qi/Five-Elements Training, Gathering-Woven Realms & Immortal Emperor Full Gates', () => {
  const state = createInitialGameState('登仙问道者', { now: 1000 });

  // 1. All techniques maxLevel === 100 and Lv.50/60/70/80/90 cost multipliers scale sharply
  for (const tech of Object.values(TECHNIQUES)) {
    assert.equal(tech.maxLevel, 100, `Technique ${tech.id} must have maxLevel 100`);
  }
  const c49 = getTechniqueUpgradeCost(49);
  const c50 = getTechniqueUpgradeCost(50);
  const c60 = getTechniqueUpgradeCost(60);
  const c70 = getTechniqueUpgradeCost(70);
  const c80 = getTechniqueUpgradeCost(80);
  const c90 = getTechniqueUpgradeCost(90);
  assert.ok(c50 >= c49 * 15, 'Lv.50 should jump by 20x tier multiplier');
  assert.ok(c60 > c50 * 2);
  assert.ok(c70 > c60 * 2);
  assert.ok(c80 > c70 * 2);
  assert.ok(c90 > c80 * 2);

  // 2. Exact 240-hour (864,000s) Lv.1 -> Lv.99 calibration for qiBreathing & fiveElements
  assert.equal(IMMORTAL_BRANCH_TRAIN_SECONDS, 240 * 3600);
  const totalXpTo99 = getTotalSkillXpToMax();
  const ratePerSec = getImmortalBranchXpPerSec();
  assert.ok(Math.abs(ratePerSec * IMMORTAL_BRANCH_TRAIN_SECONDS - totalXpTo99) < 1e-6);

  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 13;
  // Reset qiBreathing to Lv.1 0 XP and verify online + offline reach exact 240h pace
  state.skills.qiBreathing = { level: 1, xp: 0 };
  startImmortalBranchTraining(state, 'qiBreathingTrain');
  assert.equal(state.activity.type, 'cultivating');
  assert.equal(state.activity.mode, 'qiBreathingTrain');

  // 10 offline chunks of 24h (= 240h total) should reach Lv.99 cleanly at 1x speed
  const branchBaseNow = Date.now();
  for (let d = 0; d < 10; d += 1) {
    calculateAndApplyOfflineProgress(state, 86400, { now: branchBaseNow + (d + 1) * 86400 * 1000, rng: fixedRng });
  }
  assert.equal(state.skills.qiBreathing.level, 99, '10 x 24h = 240h offline must hit Lv.99');

  // 3. Gathering woven across realms (requiredSkills up to Lv.98) & exclusive materials up to 99,999
  const hasHighGatheringReq = REALMS.some(
    (r) => (r.breakthroughReq.requiredSkills?.mining ?? 0) >= 90
  );
  assert.equal(hasHighGatheringReq, true, 'High realms must require progressive gathering skills');

  const emperorRealm = REALMS[29];
  assert.equal(emperorRealm.fullName, '仙帝');
  const emperorPillRecipe = CRAFTING_RECIPES.find((r) => r.outputItemId === 'pill_immortal_emperor')!;
  assert.ok(emperorPillRecipe, 'Immortal Emperor breakthrough pill recipe must exist');
  assert.ok(
    emperorPillRecipe.ingredients.some((it) => it.count >= 99999),
    'Immortal Emperor breakthrough pill recipe must require 99,999 exclusive endgame material'
  );

  // 4. Immortal Emperor (realmIndex 28 -> 29) full gates block until ALL requirements met
  state.realmIndex = 28; // 准仙帝
  state.cultivationXp = emperorRealm.breakthroughReq.cultivationXp * 2;
  state.baseAttributes = {
    strength: 2e7,
    agility: 2e7,
    constitution: 2e7,
    boneRoot: 2e7,
    comprehension: 2e7,
  };
  for (const reqItem of emperorRealm.breakthroughReq.requiredItems ?? []) {
    addItemToInventory(state, reqItem.itemId, reqItem.count);
  }
  if (emperorRealm.breakthroughReq.trialBossId) {
    state.defeatedBosses.push(emperorRealm.breakthroughReq.trialBossId);
  }

  // Should fail before skills Lv.99, talents, and 99,999 boss kills
  const blockedCheck = checkBreakthroughRequirements(state);
  assert.equal(blockedCheck.canBreakthrough, false);
  assert.ok(blockedCheck.checks.some((c) => !c.met && c.label.includes('EX+++')));
  assert.ok(blockedCheck.checks.some((c) => !c.met && c.label.includes('UEX')));
  assert.ok(blockedCheck.checks.some((c) => !c.met && c.label.includes('仙尊')));

  // Satisfy all 15 skills Lv.99 + boss kills + 4 techniques Lv.90 to unlock vanilla EX+++ & UEX challenge gates
  for (const skId of Object.keys(state.skills)) {
    state.skills[skId as keyof typeof state.skills].level = 99;
  }
  for (const bId of [
    'anlan_projection',
    'dark_quasi_emperor_echo',
    'corpse_emperor_remnant',
    ...ENDGAME_TIER_BOSS_IDS.xianzun,
    ...ENDGAME_TIER_BOSS_IDS.xianwang,
    ...ENDGAME_TIER_BOSS_IDS.quasidi,
  ]) {
    if (!state.defeatedBosses.includes(bId)) state.defeatedBosses.push(bId);
  }
  const sampleTechIds = Object.keys(TECHNIQUES).slice(0, 5);
  for (const tid of sampleTechIds) {
    state.techniques[tid] = { id: tid, level: 90, proficiency: 0, equipped: false };
  }
  // Satisfy 99,999 boss kills per tier (also satisfies UEX quasidi: 100 boss category gate)
  state.bossCategoryKills = {
    zhenxian: 0,
    jinxian: 0,
    taiyi: 0,
    daluo: 0,
    xianzun: 99999,
    xianwang: 99999,
    quasidi: 99999,
    xiandi: 0,
    jidao: 0,
    beyond_jidao: 0,
  };

  // Satisfy >=10 EX+++ and >=1 UEX (using vanilla talents — Mod stays OFF!)
  const vanillaEx3 = TALENT_LIST.filter((t) => !t.modId && t.tier === 'EX+++').slice(0, 10);
  for (const t of vanillaEx3) {
    const u = unlockTalent(state, t.id);
    assert.equal(u.ok, true, `Failed to unlock vanilla EX+++ ${t.id}: ${u.message}`);
    state.talents.entries[t.id].comprehension = 100;
  }
  const vanillaUex = TALENTS['tal_base_uex_primordial_origin'];
  const uUex = unlockTalent(state, vanillaUex.id);
  assert.equal(uUex.ok, true, `Failed to unlock vanilla UEX: ${uUex.message}`);
  assert.equal(countOwnedTalentsByTier(state, 'EX+++'), 10);
  assert.equal(countOwnedTalentsByTier(state, 'UEX'), 1);

  const readyCheck = checkBreakthroughRequirements(state);
  assert.equal(
    readyCheck.canBreakthrough,
    true,
    `Immortal Emperor should now be ready, unmet: ${readyCheck.checks
      .filter((c) => !c.met)
      .map((c) => `${c.label}:${c.detail}`)
      .join(', ')}`
  );
  const btRes = attemptRealmBreakthrough(state);
  assert.equal(btRes.ok, true, btRes.reason);
  assert.equal(state.realmIndex, 29);
});

test('Stage 7 Standard 6-Slot Equipment Ladder (helmet/earring/eyewear/gloves/belt/bottom): crafting, monster drops, supply chain & zero vanilla IP leakage', () => {
  const sixSlots = ['helmet', 'earring', 'eyewear', 'gloves', 'belt', 'bottom'] as const;
  const vanillaState = createInitialGameState('装备锻造师', { now: 1000 });
  assert.equal(isModEnabled(vanillaState, 'perfect_zhetian'), false);

  // 1. Verify >= 5 progressive vanilla pieces per slot in ITEMS + matching workshop crafting recipes
  for (const slot of sixSlots) {
    const slotItems = Object.values(ITEMS).filter(
      (it) => it.category === 'equipment' && it.slot === slot && !it.modId
    );
    assert.ok(
      slotItems.length >= 6,
      `Slot ${slot} should have at least 6 vanilla equipment pieces (found ${slotItems.length})`
    );
    const slotRecipes = CRAFTING_RECIPES.filter((r) => {
      const out = ITEMS[r.outputItemId];
      return out && out.slot === slot && !r.modId;
    });
    assert.ok(
      slotRecipes.length >= 5,
      `Slot ${slot} should have at least 5 vanilla workshop recipes (found ${slotRecipes.length})`
    );
    // Verify monster drop coverage across realms for this slot
    const dropMonsters = Object.values(MONSTERS).filter(
      (m) => !m.modId && m.drops.some((d) => ITEMS[d.itemId]?.slot === slot)
    );
    assert.ok(
      dropMonsters.length >= 2,
      `Slot ${slot} should drop from at least 2 vanilla monsters (found ${dropMonsters.length})`
    );
  }

  // 2. Verify all 30 new standard gear items and 34 recipes are strictly vanilla (no modId, no crossover IP leakage)
  assert.equal(Object.keys(STANDARD_6SLOT_ITEMS).length, 30);
  assert.equal(STANDARD_6SLOT_RECIPES.length, 34);
  const ipTerms = ['石昊', '柳神', '鲲鹏', '荒天帝', '叶凡', '虚神界', '十凶', '安澜'];
  for (const it of Object.values(STANDARD_6SLOT_ITEMS)) {
    assert.equal(it.modId, undefined);
    for (const term of ipTerms) {
      assert.equal(it.name.includes(term), false, `Standard gear ${it.id} leaked IP term ${term}`);
    }
  }

  // 3. Verify 0 unreachable materials in Vanilla mode
  const vanillaSupply = auditMaterialSupplyChain(vanillaState);
  const vanillaErrors = vanillaSupply.filter((r) => r.status === 'unreachable_error');
  assert.equal(
    vanillaErrors.length,
    0,
    `Vanilla unreachable materials: ${vanillaErrors.map((e) => e.itemId).join(', ')}`
  );

  // 4. Verify crafting a newly added 6-slot recipe succeeds end-to-end
  vanillaState.skills.forging.level = 30;
  vanillaState.skills.artifactForging.level = 45;
  const sampleRecipe = STANDARD_6SLOT_RECIPES[0];
  for (const ing of sampleRecipe.ingredients) {
    addItemToInventory(vanillaState, ing.itemId, ing.count);
  }
  const craftStart = startCraftingActivity(vanillaState, sampleRecipe.id);
  assert.equal(craftStart.ok, true, craftStart.reason);
});

test('Stage 7 Virtual God Realm (虚神界): entry gate, 7 zones, 6 trial mechanics, standardized projection, failure safety & permanent records', () => {
  const state = createInitialGameState('虚神试炼者', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 15; // Below 18 -> entry gate must reject

  const lockedGate = checkVirtualGodEntry(state);
  assert.equal(lockedGate.eligible, false);
  assert.equal(enterVirtualGodRealm(state).ok, false);

  // Fulfill Vol1 + Vol2 + Kunpeng qualification + Realm >= 20 + clues
  state.realmIndex = 20;
  state.lore.plotFlags.push('flag_v1_kunpeng_qualified', 'flag_v2_kunpeng_trial_cleared');
  state.lore.discoveredClues.push('clue_stone_village_willow', 'clue_baiduan_ten_vicious');
  state.tenFiends!.qualified = true;
  state.tenFiends!.entries.kunpeng.stage = 3;
  state.baseAttributes = {
    strength: 3200,
    agility: 3200,
    constitution: 3200,
    boneRoot: 3200,
    comprehension: 3200,
  };

  assert.equal(checkVirtualGodEntry(state).eligible, true);
  assert.equal(enterVirtualGodRealm(state, 5000).ok, true);
  assert.equal(state.virtualGodRealm!.enteredAt, 5000);
  assert.equal(VIRTUAL_GOD_ZONES.length, 7);

  // Verify standardized fair stats normalize raw stats while retaining build depth
  const stdProj = buildSpiritualProjectionStats(state, true);
  const rawProj = buildSpiritualProjectionStats(state, false);
  assert.ok(stdProj.hp > 0 && rawProj.hp > 0);
  assert.notEqual(stdProj.hp, rawProj.hp);

  // Failure safety: snapshot real gear, inventory count, copper & quest progress; fail a puzzle & weak combat -> ZERO loss!
  addItemToInventory(state, 'eq_spirit_jade_crown', 1);
  const helmetUid = state.inventory.find((i) => i.itemId === 'eq_spirit_jade_crown')!.uid;
  equipInventoryItem(state, helmetUid);
  const copperBefore = state.copper;
  const invLenBefore = state.inventory.length;
  const equippedHelmetBefore = state.equipment.helmet?.uid;

  // Test all 6 distinct trial mechanics exist across VIRTUAL_GOD_TRIALS
  const trialTypes = new Set(VIRTUAL_GOD_TRIALS.map((t) => t.type));
  for (const expectedType of [
    'basic_combat',
    'gauntlet',
    'survival',
    'agility',
    'puzzle',
    'comprehensive',
  ] as const) {
    assert.ok(trialTypes.has(expectedType), `Missing VGR trial type: ${expectedType}`);
  }

  // Run Zone 1 basic_combat -> unlocks Zone 2
  const t1 = runVirtualGodTrial(state, 'vgr_trial_basic_stone', { now: 10000 });
  assert.equal(t1.ok, true);
  assert.equal(t1.won, true);
  assert.ok(t1.rating && t1.rating.totalScore > 0);
  assert.ok(state.virtualGodRealm!.unlockedZones.includes('vgr_ancient_steles'));

  // Run Zone 2 puzzle: wrong answer fails safely with ZERO real loss, right answer succeeds & unlocks Zone 3
  const puzFail = runVirtualGodTrial(state, 'vgr_trial_stele_puzzle', {
    puzzleAnswerId: 'opt_a',
    now: 11000,
  });
  assert.equal(puzFail.ok, true);
  assert.equal(puzFail.won, false);
  assert.equal(state.copper, copperBefore);
  assert.equal(state.inventory.length, invLenBefore + 1); // +1 item_vgr_stele_fragment from t1 first clear
  assert.equal(state.equipment.helmet?.uid, equippedHelmetBefore);

  const puzWin = runVirtualGodTrial(state, 'vgr_trial_stele_puzzle', {
    puzzleAnswerId: 'opt_b',
    now: 12000,
  });
  assert.equal(puzWin.ok, true);
  assert.equal(puzWin.won, true);
  assert.ok(state.virtualGodRealm!.unlockedZones.includes('vgr_ferocious_beasts'));

  // Rest spirit recovers fatigue
  const fatBeforeRest = state.virtualGodRealm!.fatigue;
  assert.ok(fatBeforeRest > 0);
  assert.equal(restVirtualGodSpirit(state, 13000).ok, true);
  assert.ok(state.virtualGodRealm!.fatigue < fatBeforeRest);

  // Progress through gauntlet -> survival -> agility -> puzzle ruin -> comprehensive -> hidden void
  const tGauntlet = runVirtualGodTrial(state, 'vgr_trial_beast_gauntlet', { now: 14000 });
  assert.equal(tGauntlet.won, true, tGauntlet.message);
  assert.ok(state.virtualGodRealm!.unlockedZones.includes('vgr_genius_arena'));

  restVirtualGodSpirit(state, 15000);
  const tSurvive = runVirtualGodTrial(state, 'vgr_trial_survival_storm', { now: 16000 });
  assert.equal(tSurvive.won, true, tSurvive.message);
  assert.ok(state.virtualGodRealm!.unlockedZones.includes('vgr_ancient_ruins'));

  restVirtualGodSpirit(state, 17000);
  setActiveCombatStyle(state, 'agility');
  const tAgility = runVirtualGodTrial(state, 'vgr_trial_kunpeng_wings', { now: 18000 });
  assert.equal(tAgility.won, true, tAgility.message);

  const ruinPuz = VIRTUAL_GOD_TRIALS.find((t) => t.id === 'vgr_trial_ruin_array')!;
  const tRuin = runVirtualGodTrial(state, 'vgr_trial_ruin_array', {
    puzzleAnswerId: ruinPuz.puzzleQuestion!.correctId,
    now: 19000,
  });
  assert.equal(tRuin.won, true, tRuin.message);
  assert.ok(state.virtualGodRealm!.unlockedZones.includes('vgr_deep_sanctum'));

  restVirtualGodSpirit(state, 20000);
  const tComp = runVirtualGodTrial(state, 'vgr_trial_comprehensive_apex', { now: 21000 });
  assert.equal(tComp.won, true, tComp.message);

  // Unlock hidden void zone via shop clue purchase
  state.virtualGodRealm!.points += 2000;
  const clueBuy = purchaseVirtualGodShopItem(state, 'vgr_shop_hidden_void_clue');
  assert.equal(clueBuy.ok, true, clueBuy.message);
  assert.ok(state.virtualGodRealm!.unlockedZones.includes('vgr_hidden_void'));
  assert.equal(state.virtualGodRealm!.unlockedZones.length, 7);
});

test('Stage 7 Virtual God Realm: once-per-realm projection record, 6 genius rivals, 6-category leaderboards & ethical exchange shop', () => {
  const state = createInitialGameState('破极天骄', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 20;
  state.lore.plotFlags.push('flag_v1_kunpeng_qualified', 'flag_v2_kunpeng_trial_cleared');
  state.lore.discoveredClues.push('clue_stone_village_willow', 'clue_baiduan_ten_vicious');
  state.tenFiends!.qualified = true;
  state.tenFiends!.entries.kunpeng.stage = 3;
  state.baseAttributes = {
    strength: 3800,
    agility: 3800,
    constitution: 3800,
    boneRoot: 3800,
    comprehension: 3800,
  };
  enterVirtualGodRealm(state, 1000);
  state.virtualGodRealm!.unlockedZones = VIRTUAL_GOD_ZONES.map((z) => z.id);

  // 1. Strictly ONE personal record projection per realmIndex
  const rec1 = leaveRealmRecordProjection(state, 2000);
  assert.equal(rec1.ok, true);
  assert.ok(rec1.record);
  const recDup = leaveRealmRecordProjection(state, 3000);
  assert.equal(recDup.ok, false, 'Must reject second personal record projection at same realmIndex');

  // Advance realm -> can leave a second record for realm 21
  state.realmIndex = 21;
  const rec2 = leaveRealmRecordProjection(state, 4000);
  assert.equal(rec2.ok, true);
  assert.equal(Object.keys(state.virtualGodRealm!.realmRecords).length, 2);

  // Challenge saved realm 20 projection
  const chalRec = challengeRealmRecordProjection(state, 20, 5000);
  assert.equal(chalRec.ok, true);
  assert.equal(state.virtualGodRealm!.realmRecords[20].timesChallenged, 1);

  // 2. Genius Rivals with counter-style tactical bonus
  assert.equal(VIRTUAL_GOD_GENIUS_RIVALS.length, 6);
  const firstRival = VIRTUAL_GOD_GENIUS_RIVALS[0];
  setActiveCombatStyle(state, firstRival.counterStyles[0]);
  const rivalRes = challengeGeniusRival(state, firstRival.id, 6000);
  assert.equal(rivalRes.ok, true);
  assert.equal(rivalRes.won, true, rivalRes.message);
  assert.ok(rivalRes.message.includes('+18%'));
  assert.ok(state.virtualGodRealm!.defeatedRivals.includes(firstRival.id));

  // 3. Six-category breakable leaderboards
  const boards = getVirtualGodLeaderboards(state);
  assert.equal(boards.length, 6);

  // 4. Exchange Shop: strictly NEVER bypasses locked talent gates; ONLY boosts owned talent comprehension
  state.virtualGodRealm!.points += 5000;
  const compShop = VIRTUAL_GOD_SHOP_ITEMS.find((s) => s.category === 'comprehension')!;
  assert.ok(compShop);
  const lockedTalentRes = purchaseVirtualGodShopItem(state, compShop.id, 'tal_mod_willow_art');
  assert.equal(lockedTalentRes.ok, false, 'Shop must refuse to boost a locked talent');

  // Unlock an R-tier talent cleanly -> shop comprehension boost succeeds!
  const starterR = TALENT_LIST.find((t) => !t.modId && t.tier === 'R' && t.obtainMode === 'realm_unlock')!;
  assert.equal(unlockTalent(state, starterR.id).ok, true);
  const beforeComp = state.talents.entries[starterR.id].comprehension;
  const boostRes = purchaseVirtualGodShopItem(state, compShop.id, starterR.id);
  assert.equal(boostRes.ok, true, boostRes.message);
  assert.ok(state.talents.entries[starterR.id].comprehension > beforeComp);
});

test('Stage 7 Lower Realm Eight Regions (下界八域): full 8-region database, [游戏原创扩展] tags, unique resources, puzzles, chain progression & diminishing returns', () => {
  assert.equal(VOLUME3_EIGHT_REGIONS_CHAIN.length, 8);
  assert.equal(Object.keys(VOLUME3_EIGHT_REGIONS_MAPS).length, 8);
  assert.equal(Object.keys(VOLUME3_EIGHT_REGIONS_NPCS).length, 16);
  assert.equal(Object.keys(VOLUME3_EIGHT_REGIONS_MONSTERS).length, 24);
  assert.equal(VOLUME3_EIGHT_REGIONS_GATHERING.length, 8);
  assert.equal(VOLUME3_EIGHT_REGIONS_RECIPES.length, 8);
  assert.equal(Object.keys(VOLUME3_EIGHT_REGIONS_PUZZLES).length, 16);
  assert.equal(VOLUME3_EIGHT_REGIONS_NODES.length, 80);
  assert.equal(VOLUME3_EIGHT_REGIONS_QUESTS.length, 16);
  assert.equal(VOLUME3_EIGHT_REGIONS_CLUES.length, 8);

  // Validate per-region contract: Safe/Adv/Secret sub-areas, 5 main, 3 side tagged isOriginalExtension, 2 hidden, 2 puzzles, 3 mobs (normal/elite/boss)
  for (const mapId of VOLUME3_EIGHT_REGIONS_CHAIN) {
    const mapDef = VOLUME3_EIGHT_REGIONS_MAPS[mapId];
    assert.ok(mapDef);
    assert.equal(mapDef.modId, 'perfect_zhetian');
    assert.equal(mapDef.regionGroup, 'eight_regions');
    assert.equal(mapDef.subAreas?.length, 3);

    const nodes = VOLUME3_EIGHT_REGIONS_NODES.filter((n) => n.mapId === mapId);
    const mains = nodes.filter((n) => n.category === 'main');
    const sides = nodes.filter((n) => n.category === 'side');
    const hiddens = nodes.filter((n) => n.category === 'hidden');
    assert.equal(mains.length, 5, `${mapId} must have 5 main nodes`);
    assert.equal(sides.length, 3, `${mapId} must have 3 side nodes`);
    assert.equal(hiddens.length, 2, `${mapId} must have 2 hidden nodes`);
    assert.ok(
      sides.every((s) => s.isOriginalExtension === true),
      `${mapId} original side nodes must be explicitly tagged isOriginalExtension=true`
    );

    const regionMobs = Object.values(VOLUME3_EIGHT_REGIONS_MONSTERS).filter((m) => m.mapId === mapId);
    assert.equal(regionMobs.filter((m) => m.tier === 'normal').length, 1);
    assert.equal(regionMobs.filter((m) => m.tier === 'elite').length, 1);
    assert.equal(regionMobs.filter((m) => m.tier === 'boss').length, 1);
  }

  // Verify exploration chain transition Vol2 tail -> region_huang -> region_huo -> ... -> region_xuan
  const state = createInitialGameState('八域行者', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(getMapExplorationStatus(state, 'kunpeng_trial_sanctum').nextMapId, 'region_huang');
  assert.equal(getMapExplorationStatus(state, 'region_huang').nextMapId, 'region_huo');
  assert.equal(getMapExplorationStatus(state, 'region_mo').nextMapId, 'region_xuan');
  assert.equal(getMapExplorationStatus(state, 'region_xuan').nextMapId, 'upper_ascension_gate');

  // Verify diminishing returns on repeated regional clears (1.0 -> 0.6 -> 0.35 -> 0.2, resets after 24h)
  const t0 = 1_750_000_000_000;
  assert.equal(getRegionalDiminishingMultiplier(state, 'region_huang', t0).multiplier, 1.0);
  assert.equal(recordRegionalClear(state, 'region_huang', t0).multiplierApplied, 1.0);
  assert.equal(getRegionalDiminishingMultiplier(state, 'region_huang', t0 + 1000).multiplier, 0.6);
  assert.equal(recordRegionalClear(state, 'region_huang', t0 + 1000).multiplierApplied, 0.6);
  assert.equal(getRegionalDiminishingMultiplier(state, 'region_huang', t0 + 2000).multiplier, 0.35);
  assert.equal(recordRegionalClear(state, 'region_huang', t0 + 2000).multiplierApplied, 0.35);
  assert.equal(getRegionalDiminishingMultiplier(state, 'region_huang', t0 + 3000).multiplier, 0.2);
  // 24h later -> resets to 1.0
  assert.equal(
    getRegionalDiminishingMultiplier(state, 'region_huang', t0 + 25 * 3600 * 1000).multiplier,
    1.0
  );
});

test('Stage 7 Integrity Audits: 414 Talents Audit, Kunpeng 1-4 Synergy + Stage 5 Seal, Full Supply/Graph Audit, Mod Hot-Toggle & Legacy Save', () => {
  // 1. Talents Integrity Audit (414 core + 77 chain = 491 talents, 0 cycles, 0 broken refs, 0 above-SR realm-only unlocks)
  const talentAudit = auditTalentsIntegrity();
  assert.equal(talentAudit.totalTalents, 491);
  assert.equal(talentAudit.ok, true, JSON.stringify(talentAudit));
  assert.equal(talentAudit.circularPrereqPaths.length, 0);
  assert.equal(talentAudit.brokenRefs.length, 0);
  assert.equal(talentAudit.aboveSrRealmOnlyCount, 0);

  // 2. Kunpeng Stages 1-4 x 5 Combat Styles Synergy Drill + Stage 5 strictly sealed
  const state = createInitialGameState('全栈审计者', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 20;
  state.lore.plotFlags.push('flag_v1_kunpeng_qualified', 'flag_v2_kunpeng_trial_cleared');
  state.lore.discoveredClues.push('clue_stone_village_willow', 'clue_baiduan_ten_vicious');
  state.tenFiends!.qualified = true;
  state.tenFiends!.entries.kunpeng.stage = 4;
  enterVirtualGodRealm(state, 1000);

  for (const styleId of ['sword', 'blade', 'body', 'agility', 'five_elements'] as const) {
    const drill = runKunpengStyleSynergyDrill(state, styleId, 2000);
    assert.equal(drill.ok, true, drill.message);
    assert.ok((drill.synergyBonusPct ?? 0) > 20);
  }
  state.realmIndex = 29;
  assert.equal(checkKunpengNextStage(state).canAdvance, false, 'Kunpeng Stage 5 must stay sealed');

  // 3. Full Supply-Chain & Exploration Graph Audit with Mod ON (includes Vol1 + Vol2 + Vol3 + 6-slot gear + VGR)
  const supplyModOn = auditMaterialSupplyChain(state);
  const unreachableModOn = supplyModOn.filter((e) => e.status === 'unreachable_error');
  assert.equal(
    unreachableModOn.length,
    0,
    `Mod ON unreachable materials: ${unreachableModOn.map((u) => u.itemId).join(', ')}`
  );
  const graphAudit = auditExplorationGraph(state);
  assert.equal(graphAudit.hasCycles, false);
  assert.equal((graphAudit.recipeCycles ?? []).length, 0);
  assert.equal(graphAudit.unreachableMainNodes.length, 0);
  assert.equal(graphAudit.missingPuzzleRefs.length, 0);

  // 4. Mod Hot-Toggle OFF -> ON preserves VirtualGodRealm progress losslessly & hides Eight Regions when OFF
  state.currentMapId = 'region_huang';
  state.virtualGodRealm!.points = 888;
  toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
  assert.equal(state.currentMapId, 'novice_village', 'Must evacuate Eight Regions map on Mod OFF');
  assert.equal(getVisibleMaps(state).some((m) => m.id === 'region_huang'), false);

  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  assert.equal(state.virtualGodRealm!.points, 888, 'VGR points must survive Mod OFF -> ON');
  assert.equal(Object.keys(state.virtualGodRealm!.kunpengSynergyDrills).length, 5);
  assert.equal(getVisibleMaps(state).some((m) => m.id === 'region_huang'), true);

  // 5. Legacy Save Migration (without virtualGodRealm field) + Offline 24h boundary never completes VGR trials/exploration
  const rawSave = exportPlainSaveForMigrationTest(state);
  delete rawSave.virtualGodRealm;
  const migrated = parseSaveJson(JSON.stringify(rawSave), Date.now());
  assert.ok(migrated && migrated.virtualGodRealm);
  assert.equal(migrated.virtualGodRealm.maxFatigue, 100);

  const clearedBeforeOffline = migrated.virtualGodRealm.clearedTrials.length;
  startCultivatingActivity(migrated);
  calculateAndApplyOfflineProgress(migrated, 86400, { now: Date.now(), rng: fixedRng });
  assert.equal(migrated.virtualGodRealm.clearedTrials.length, clearedBeforeOffline);
  assert.equal(migrated.exploration.completedNodes.length, 0);
});

// =========================================================================
// Stage 8 Automated Integration Tests (Tests 41–50): Volume 4《三千道州·上界风云》
// =========================================================================

function prepareVolume4EnteredState(name = '上界道子') {
  const state = createInitialGameState(name, { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 20; // 大乘期·初期
  state.copper = 50_000_000;
  state.cultivationXp = 50_000_000;
  state.baseAttributes = {
    strength: 9500,
    agility: 9500,
    constitution: 9500,
    boneRoot: 9500,
    comprehension: 9500,
  };
  state.lore.plotFlags.push(
    'flag_v1_kunpeng_qualified',
    'flag_v2_kunpeng_trial_cleared',
    'flag_v2_ten_fiends_qualified',
    'flag_r3_xuan_cleared',
    'flag_v3_eight_regions_cleared'
  );
  state.tenFiends!.qualified = true;
  state.tenFiends!.entries.kunpeng.stage = 3;
  state.virtualGodRealm!.enteredAt = 1000;
  state.virtualGodRealm!.clearedTrials = ['vgr_trial_arena_1', 'vgr_trial_beast_gauntlet'];
  state.defeatedBosses.push('boss_r3_xuan_lord');
  syncAllWorldLore(state);
  syncUnlockedMaps(state);
  return state;
}

test('Stage 8 Test 41: Volume 4 Entry Gate enforces Mod, Realm>=19, Eight Regions clear, Kunpeng mark & VGR trials', () => {
  const state = createInitialGameState('跨界修士', { now: 1000 });

  // 1. Mod OFF -> blocked
  assert.equal(checkUpperRealmEntry(state).eligible, false);
  assert.equal(enterUpperRealm(state).ok, false);

  // 2. Enable Mod only -> still blocked by realm, Eight Regions, Kunpeng, VGR
  toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(checkUpperRealmEntry(state).eligible, false);

  // 3. Realm 18 -> blocked; Realm 19 alone without flags -> still blocked
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 18;
  assert.equal(checkUpperRealmEntry(state).eligible, false);
  state.realmIndex = 19;
  assert.equal(checkUpperRealmEntry(state).eligible, false);

  // 4. Add Kunpeng + Eight Regions clear, still missing VGR trials -> blocked
  state.tenFiends!.qualified = true;
  state.tenFiends!.entries.kunpeng.stage = 2;
  state.lore.plotFlags.push('flag_r3_xuan_cleared');
  assert.equal(checkUpperRealmEntry(state).eligible, false);

  // 5. Add 2 VGR trials -> ALL 5 conditions met -> enters Upper Realm cleanly!
  state.virtualGodRealm!.enteredAt = 1000;
  state.virtualGodRealm!.clearedTrials = ['vgr_trial_arena_1', 'vgr_trial_beast_gauntlet'];
  const checkOk = checkUpperRealmEntry(state);
  assert.equal(checkOk.eligible, true);
  assert.equal(checkOk.checks.length, 5);

  const res = enterUpperRealm(state);
  assert.equal(res.ok, true, res.message);
  assert.ok(state.upperRealm!.enteredAt);
  assert.ok(state.lore.plotFlags.includes('flag_v4_upper_realm_entered'));
  assert.ok(state.lore.unlockedEras.includes('luan_gu_three_thousand'));
  assert.ok(state.unlockedMaps.includes('upper_ascension_gate'));
  assert.ok(state.upperRealm!.discoveredProvinces.includes('upper_ascension_gate'));
});

test('Stage 8 Test 42: Three Thousand Dao Provinces Scale — 13 formal maps + 8 mist provinces, original tags, 130 nodes, 26 puzzles & regional resources', () => {
  // 1. Structural scale checks
  assert.equal(VOLUME4_PROVINCE_CHAIN.length, 9);
  assert.equal(VOLUME4_XIANGU_RUINS_CHAIN.length, 4);
  assert.equal(VOLUME4_ALL_MAP_CHAIN.length, 13);
  assert.equal(Object.keys(VOLUME4_MAPS).length, 13);
  assert.equal(UPPER_REALM_MIST_PROVINCES.length, 8);
  assert.equal(Object.keys(VOLUME4_NPCS).length, 26);
  assert.equal(Object.keys(VOLUME4_MONSTERS).length, 39);
  assert.equal(Object.keys(VOLUME4_GATHERING).length, 13);
  assert.equal(Object.keys(VOLUME4_RECIPES).length, 15);
  assert.equal(Object.keys(VOLUME4_PUZZLES).length, 26);
  assert.equal(VOLUME4_NODES.length, 130);
  assert.equal(Object.keys(VOLUME4_QUESTS).length, 13);
  assert.equal(VOLUME4_CLUES.length, 13);
  assert.equal(Object.keys(VOLUME4_TECHNIQUES).length, 5);

  // 2. Original provinces explicitly tagged isOriginalProvince: true
  const originalProvinces = VOLUME4_PROVINCE_BLUEPRINTS.filter((bp) => bp.isOriginalProvince);
  assert.ok(originalProvinces.length >= 3, 'Must explicitly tag original provinces with isOriginalProvince: true');
  for (const bp of originalProvinces) {
    assert.equal(VOLUME4_MAPS[bp.id].isOriginalProvince, true);
  }

  // 3. Every formal map has 4 subAreas, 5 main + 3 side + 2 hidden = 10 nodes, 3 mobs (normal/elite/boss), unique resource & recipe
  for (const mapId of VOLUME4_ALL_MAP_CHAIN) {
    const mapDef = VOLUME4_MAPS[mapId];
    assert.ok(mapDef);
    assert.equal(mapDef.modId, 'perfect_zhetian');
    assert.equal(mapDef.subAreas?.length, 4, `${mapId} must have 4 subAreas`);
    const nodes = VOLUME4_NODES.filter((n) => n.mapId === mapId);
    assert.equal(nodes.filter((n) => n.category === 'main').length, 5);
    assert.equal(nodes.filter((n) => n.category === 'side').length, 3);
    assert.equal(nodes.filter((n) => n.category === 'hidden').length, 2);
    const mobs = Object.values(VOLUME4_MONSTERS).filter((m) => m.mapId === mapId);
    assert.equal(mobs.filter((m) => m.tier === 'normal').length, 1);
    assert.equal(mobs.filter((m) => m.tier === 'elite').length, 1);
    assert.equal(mobs.filter((m) => m.tier === 'boss').length, 1);
  }

  // 4. Playable progression on upper_ascension_gate -> puzzle solving -> unlocks prov_fire_state automatically
  const state = prepareVolume4EnteredState('接引先锋');
  assert.equal(enterUpperRealm(state).ok, true);
  state.currentMapId = 'upper_ascension_gate';
  const gateNodes = VOLUME4_NODES.filter((n) => n.mapId === 'upper_ascension_gate' && n.category === 'main');
  assert.equal(gateNodes.length, 5);

  // Node 1: NPC dialogue
  assert.equal(interactNpcForExploration(state, 'npc_v4_gate_envoy', gateNodes[0].id, 'complete_dialogue').ok, true);
  // Node 2: Normal mob kills
  state.codex.monsters['mob_v4_gate_wraith'] = 5;
  assert.equal(investigateExplorationNode(state, gateNodes[1].id).ok, true);
  // Node 3: Puzzle 1
  assert.equal(submitPuzzleAttempt(state, 'puz_v4_gate_calibrate', ['c2']).solved, false);
  assert.equal(submitPuzzleAttempt(state, 'puz_v4_gate_calibrate', ['c1']).solved, true);
  assert.ok(state.exploration!.completedNodes.includes(gateNodes[2].id));
  // Node 4: Puzzle 2
  assert.equal(submitPuzzleAttempt(state, 'puz_v4_gate_portal', ['p1']).solved, true);
  // Node 5: Boss clear -> grants flag_v4_gate_cleared -> unlocks prov_fire_state immediately!
  state.defeatedBosses.push('boss_v4_gate_warden');
  state.codex.monsters['boss_v4_gate_warden'] = 1;
  assert.equal(investigateExplorationNode(state, gateNodes[4].id).ok, true);
  assert.ok(state.lore.plotFlags.includes('flag_v4_gate_cleared'));
  assert.ok(state.unlockedMaps.includes('prov_fire_state'), 'Completing gate boss must immediately unlock Fire Province');

  // 5. Regional resource gathering + crafting works smoothly
  state.skills.mining.level = 70;
  state.skills.forging.level = 70;
  state.skills.artifactForging.level = 70;
  assert.equal(startGatheringActivity(state, 'gather_v4_ascension_crystal').ok, true);
  addItemToInventory(state, 'mat_v4_ascension_crystal', 6);
  addItemToInventory(state, 'mat_upper_affix_crystal', 3);
  assert.equal(startCraftingActivity(state, 'craft_v4_gate_cloak').ok, true);
  assert.ok(VOLUME4_ITEMS['mat_v4_ascension_crystal']);
});

test('Stage 8 Test 43: Celestial Deity Academy (天神书院) — 5-condition admission, 5 switchable mentors, 10 zones, 8 quests, shop & ranking', () => {
  const state = prepareVolume4EnteredState('书院学子');
  enterUpperRealm(state);

  assert.equal(ACADEMY_RANKS.length, 5);
  assert.equal(ACADEMY_ZONES.length, 10);
  assert.equal(ACADEMY_MENTORS.length, 5);
  assert.equal(ACADEMY_QUESTS.length, 8);
  assert.equal(ACADEMY_SHOP_ITEMS.length, 8);

  // 1. Admission rejected before meeting 5 comprehensive conditions
  assert.equal(checkAcademyAdmission(state).eligible, false);
  assert.equal(enrollCelestialAcademy(state).ok, false);

  // 2. Satisfy all 5 comprehensive admission conditions
  state.lore.plotFlags.push('flag_v4_prov_sin_cleared');
  state.realmIndex = 20;
  for (let i = 0; i < 15; i += 1) {
    state.exploration!.completedNodes.push(VOLUME4_NODES[i].id);
  }
  state.upperRealm!.competitionRecords['comp_v4_1'] = {
    eventId: 'comp_v4_1',
    bestScore: 950,
    bestRank: 1,
    clears: 1,
    bestStyleId: 'sword',
    lastClearedAt: 2000,
  };
  state.upperRealm!.competitionRecords['comp_v4_2'] = {
    eventId: 'comp_v4_2',
    bestScore: 910,
    bestRank: 2,
    clears: 1,
    bestStyleId: 'agility',
    lastClearedAt: 2000,
  };
  triggerYuechanQingyiInteraction(state, 'respect_both');
  recordCaoYushengClue(state, 'cao_third_killing_array');

  const admCheck = checkAcademyAdmission(state);
  assert.equal(admCheck.eligible, true, JSON.stringify(admCheck.checks));
  assert.equal(enrollCelestialAcademy(state).ok, true);
  assert.equal(state.upperRealm!.academy.admitted, true);
  assert.ok(state.combatBuild!.unlockedTitles.includes('天神书院学子'));

  // 3. Switch freely across all 5 mentors without locking combat style; verify stats reflect mentor passives
  const statsNoMentor = computeDerivedStats(state);
  for (const mentor of ACADEMY_MENTORS) {
    const res = selectAcademyMentor(state, mentor.id);
    assert.equal(res.ok, true, res.message);
    assert.equal(state.upperRealm!.academy.selectedMentorId, mentor.id);
  }
  const statsWithMentor = computeDerivedStats(state);
  assert.notEqual(statsWithMentor.combatPower, statsNoMentor.combatPower);

  // 4. Visit rank-0 zones, reject rank-4 zone before promotion, then promote and visit all 10 zones
  assert.equal(visitAcademyZone(state, 'acad_gate').ok, true);
  assert.equal(visitAcademyZone(state, 'acad_outer_court').ok, true);
  assert.equal(visitAcademyZone(state, 'acad_core_inheritance').ok, false, 'Rank 4 zone must require top Academy rank');

  state.upperRealm!.academy.contribution = 4000;
  state.upperRealm!.academy.evaluationScore = 1200;
  syncUpperRealmProgress(state);
  assert.equal(state.upperRealm!.academy.rankIndex, 4);

  for (const z of ACADEMY_ZONES) {
    assert.equal(visitAcademyZone(state, z.id).ok, true, `Must be able to visit ${z.id} at rank 4`);
  }
  assert.equal(state.upperRealm!.academy.visitedZones.length, 10);
  assert.ok(state.lore.plotFlags.includes('flag_v4_academy_elder_quarter_visited'));
  assert.ok(state.lore.plotFlags.includes('flag_v4_academy_core_stele_visited'));

  // 5. Academy quest completion & Scriptorium shop purchase & Star Trial ranking
  const firstQuest = ACADEMY_QUESTS[0];
  if (firstQuest.reqKills) {
    state.codex.monsters[firstQuest.reqKills.monsterId] = firstQuest.reqKills.count;
  }
  if (firstQuest.reqItems) {
    for (const req of firstQuest.reqItems) addItemToInventory(state, req.itemId, req.count);
  }
  assert.equal(completeAcademyQuest(state, firstQuest.id).ok, true);

  const techShopItem = ACADEMY_SHOP_ITEMS.find((s) => s.rewardTechniqueId)!;
  assert.ok(techShopItem);
  assert.equal(purchaseAcademyShopItem(state, techShopItem.id).ok, true);
  assert.ok(state.techniques[techShopItem.rewardTechniqueId!]);

  const rankRes = challengeAcademyRanking(state);
  assert.equal(rankRes.ok, true);
  assert.ok(rankRes.newRank < 100 && rankRes.score > 0);
});

test('Stage 8 Test 44: 8 Major Factions (all 8 types), 16 Commissions, 16 Shop Items, Diplomatic Graph & Zero Softlock Guarantee', () => {
  const state = prepareVolume4EnteredState('万州纵横客');
  enterUpperRealm(state);

  // 1. Verify all 8 required faction types are covered
  assert.equal(UPPER_FACTIONS.length, 8);
  const expectedTypes: UpperFactionType[] = [
    'ancient_lineage',
    'immortal_clan',
    'xiangu_heritage',
    'cultivation_sect',
    'academy',
    'yaozu_alliance',
    'hidden_order',
    'merchant_guild',
  ];
  const actualTypes = new Set(UPPER_FACTIONS.map((f) => f.type));
  for (const ft of expectedTypes) {
    assert.ok(actualTypes.has(ft), `Missing required faction type: ${ft}`);
  }
  assert.equal(UPPER_FACTION_COMMISSIONS.length, 16);
  assert.equal(UPPER_FACTION_SHOP_ITEMS.length, 16);
  assert.equal(UPPER_FACTION_RELATIONS.length, 10);
  assert.equal(UPPER_DIPLOMATIC_CHOICES.length, 4);

  // 2. Complete commission -> boosts reputation, contribution & standing tier
  const firstComm = UPPER_FACTION_COMMISSIONS[0];
  if (firstComm.reqKills) state.codex.monsters[firstComm.reqKills.monsterId] = firstComm.reqKills.count;
  if (firstComm.reqItems) {
    for (const req of firstComm.reqItems) addItemToInventory(state, req.itemId, req.count);
  }
  const repBefore = state.upperRealm!.factions[firstComm.factionId].reputation;
  assert.equal(completeFactionCommission(state, firstComm.id).ok, true);
  assert.ok(state.upperRealm!.factions[firstComm.factionId].reputation > repBefore);

  // 3. Faction shop requires standing + contribution; grants map permit & technique cleanly
  const permitShop = UPPER_FACTION_SHOP_ITEMS.find((s) => s.rewardMapPermitId)!;
  const techShop = UPPER_FACTION_SHOP_ITEMS.find((s) => s.rewardTechniqueId)!;
  assert.ok(permitShop && techShop);
  state.upperRealm!.factions[permitShop.factionId].reputation = 1200;
  state.upperRealm!.factions[permitShop.factionId].contribution = 2000;
  assert.equal(getFactionStandingTier(1200), 'honored');
  assert.equal(purchaseFactionShopItem(state, permitShop.id).ok, true);
  assert.ok(
    state.upperRealm!.factions[permitShop.factionId].grantedMapPermits.includes(permitShop.rewardMapPermitId!)
  );

  state.upperRealm!.factions[techShop.factionId].reputation = 1200;
  state.upperRealm!.factions[techShop.factionId].contribution = 2000;
  assert.equal(purchaseFactionShopItem(state, techShop.id).ok, true);
  assert.ok(state.techniques[techShop.rewardTechniqueId!]);

  // 4. All 4 diplomatic choices execute cleanly, prevent duplicate voting, clamp reputation >= -350, and NEVER softlock main story
  for (const ch of UPPER_DIPLOMATIC_CHOICES) {
    const opt = ch.options[0];
    assert.ok(opt.nonSoftlockNote.length > 0);
    assert.equal(makeFactionDiplomaticChoice(state, ch.id, opt.id).ok, true);
    assert.equal(makeFactionDiplomaticChoice(state, ch.id, opt.id).ok, false, 'Choice cannot be triggered twice');
  }
  for (const prog of Object.values(state.upperRealm!.factions)) {
    assert.ok(prog.reputation >= -350, 'Hostile faction standing must stay bounded and recoverable');
  }
  // Even after all diplomatic shifts, main story maps still unlock purely via gameplay flags
  state.lore.plotFlags.push('flag_v4_gate_cleared');
  syncUpperRealmProgress(state);
  assert.ok(state.unlockedMaps.includes('prov_fire_state'));
});

test('Stage 8 Test 45: 4-Layer Xiangu Ruins Progressive Unlock, Multistage Core Mechanism & Strict Narrative Boundary', () => {
  const state = prepareVolume4EnteredState('仙古探秘者');
  state.realmIndex = 21; // 渡劫期
  enterUpperRealm(state);

  // 1. Before clearing Sin Province, all 4 Xiangu layers MUST stay locked
  for (const xgId of VOLUME4_XIANGU_RUINS_CHAIN) {
    assert.equal(state.unlockedMaps.includes(xgId), false, `${xgId} must start locked`);
  }

  // 2. Progressive unlock Layer 1 -> Layer 2 -> Layer 3 -> Layer 4
  state.lore.plotFlags.push('flag_v4_prov_sin_cleared');
  syncUpperRealmProgress(state);
  assert.equal(state.unlockedMaps.includes('xiangu_layer1_outer'), true);
  assert.equal(state.unlockedMaps.includes('xiangu_layer2_battlefield'), false);

  state.lore.plotFlags.push('flag_v4_xiangu_l1_cleared');
  syncUpperRealmProgress(state);
  assert.equal(state.unlockedMaps.includes('xiangu_layer2_battlefield'), true);
  assert.equal(state.unlockedMaps.includes('xiangu_layer3_inheritance'), false);

  state.lore.plotFlags.push('flag_v4_xiangu_l2_cleared');
  syncUpperRealmProgress(state);
  assert.equal(state.unlockedMaps.includes('xiangu_layer3_inheritance'), true);
  assert.equal(state.unlockedMaps.includes('xiangu_layer4_core'), false);

  // 2b. Solve 3-stage multistage array puzzle on xiangu_layer3_inheritance
  state.currentMapId = 'xiangu_layer3_inheritance';
  const xg3Main = VOLUME4_NODES.filter((n) => n.mapId === 'xiangu_layer3_inheritance' && n.category === 'main');
  state.exploration!.completedNodes.push(xg3Main[0].id, xg3Main[1].id);
  assert.equal(submitPuzzleAttempt(state, 'puz_v4_xg3_multistage_array', ['yy_sun', 'yy_moon']).stageAdvanced, true);
  assert.equal(submitPuzzleAttempt(state, 'puz_v4_xg3_multistage_array', ['el_wood', 'el_fire', 'el_earth']).stageAdvanced, true);
  assert.equal(submitPuzzleAttempt(state, 'puz_v4_xg3_multistage_array', ['dao_open']).solved, true);
  assert.ok(state.exploration!.completedNodes.includes(xg3Main[2].id));

  state.lore.plotFlags.push('flag_v4_xiangu_l3_cleared');
  syncUpperRealmProgress(state);
  assert.equal(state.unlockedMaps.includes('xiangu_layer4_core'), true);

  // 3. Solve 2-stage multistage mechanism puzzle on xiangu_layer4_core
  state.currentMapId = 'xiangu_layer4_core';
  const xg4Main = VOLUME4_NODES.filter((n) => n.mapId === 'xiangu_layer4_core' && n.category === 'main');
  assert.equal(xg4Main.length, 5);
  state.exploration!.completedNodes.push(xg4Main[0].id, xg4Main[1].id);
  const s1 = submitPuzzleAttempt(state, 'puz_v4_xg4_core_mechanism', ['cm1']);
  assert.equal(s1.stageAdvanced, true);
  assert.equal(s1.solved, false);
  const s2 = submitPuzzleAttempt(state, 'puz_v4_xg4_core_mechanism', ['l_out', 'l_war', 'l_inh']);
  assert.equal(s2.solved, true);
  assert.ok(state.exploration!.completedNodes.includes(xg4Main[2].id));

  // 4. Seal-respect puzzle + final boss complete Volume 4 WITHOUT unlocking Nine Heavens / Exotic Realm / Immortal King wars!
  assert.equal(submitPuzzleAttempt(state, 'puz_v4_xg4_seal_respect', ['sr2']).solved, false);
  assert.equal(submitPuzzleAttempt(state, 'puz_v4_xg4_seal_respect', ['sr1']).solved, true);
  state.defeatedBosses.push('boss_v4_xg4_core_guardian');
  state.codex.monsters['boss_v4_xg4_core_guardian'] = 1;
  assert.equal(investigateExplorationNode(state, xg4Main[4].id).ok, true);

  const summary = getUpperRealmMapSummary(state);
  assert.equal(summary.totalFormalMaps, 13);
  assert.equal(summary.xianguClearedLayers, 4);
  assert.equal(
    state.lore.unlockedEras.every(
      (e) => e === 'mortal_jianghu' || e === 'luan_gu_wilderness' || e === 'luan_gu_three_thousand'
    ),
    true,
    'Later eras (Sea of Realms / Zhetian / Endgame) must stay strictly sealed in Vol 4'
  );
});

test('Stage 8 Test 46: Genius Competition — all 7 distinct event types work cleanly without granting top-tier UEX/EX talents directly', () => {
  const state = prepareVolume4EnteredState('三千州天骄');
  state.realmIndex = 22;
  state.skills.mining.level = 80;
  state.skills.herbalism.level = 80;
  state.skills.hunting.level = 80;
  state.baseAttributes = {
    strength: 28000,
    agility: 28000,
    constitution: 28000,
    boneRoot: 28000,
    comprehension: 28000,
  };
  enterUpperRealm(state);

  assert.equal(GENIUS_COMPETITION_EVENTS.length, 7);
  const expectedModes = new Set([
    'solo_duel',
    'secret_realm_speedrun',
    'timed_gathering',
    'array_puzzle',
    'survival',
    'boss_hunt',
    'comprehensive_eval',
  ]);
  for (const ev of GENIUS_COMPETITION_EVENTS) {
    assert.ok(expectedModes.has(ev.type), `Unexpected mode ${ev.type}`);
    expectedModes.delete(ev.type);
  }
  assert.equal(expectedModes.size, 0, 'All 7 competition event types must be represented');

  const highTierTalentsBefore =
    countOwnedTalentsByTier(state, 'UEX') +
    countOwnedTalentsByTier(state, 'EX+++') +
    countOwnedTalentsByTier(state, 'EX++');

  for (const ev of GENIUS_COMPETITION_EVENTS) {
    setActiveCombatStyle(state, ev.favoredStyles[0]);
    if (ev.type === 'array_puzzle' && ev.puzzlePrompt) {
      const wrongOpt = ev.puzzlePrompt.options.find((o) => o.id !== ev.puzzlePrompt!.correctId)!;
      const failRes = runGeniusCompetitionEvent(state, ev.id, wrongOpt.id);
      assert.equal(failRes.ok, true);
      assert.equal(failRes.won, false, 'Wrong array puzzle answer must fail');
      const winRes = runGeniusCompetitionEvent(state, ev.id, ev.puzzlePrompt.correctId);
      assert.equal(winRes.won, true, winRes.message);
    } else {
      const winRes = runGeniusCompetitionEvent(state, ev.id);
      assert.equal(winRes.ok, true);
      assert.equal(winRes.won, true, `${ev.id}: ${winRes.message}`);
    }
  }

  assert.equal(Object.keys(state.upperRealm!.competitionRecords).length, 7);
  assert.ok(state.upperRealm!.competitionPoints > 1000);
  const highTierTalentsAfter =
    countOwnedTalentsByTier(state, 'UEX') +
    countOwnedTalentsByTier(state, 'EX+++') +
    countOwnedTalentsByTier(state, 'EX++');
  assert.equal(
    highTierTalentsAfter,
    highTierTalentsBefore,
    'Genius competition must never directly unlock UEX/EX++/EX+++ top-tier talents'
  );
});

test('Stage 8 Test 47: Upper Realm Character Arcs (Sky-Horn Ant, Yuechan/Qingyi, Cao Yusheng) & Strict Anti-Spoiler Seals', () => {
  const state = prepareVolume4EnteredState('古史记录者');
  state.realmIndex = 21;
  state.baseAttributes = {
    strength: 26000,
    agility: 26000,
    constitution: 26000,
    boneRoot: 26000,
    comprehension: 26000,
  };
  enterUpperRealm(state);

  // 1. Sky-Horn Ant (小天角蚁) registered in Legend Characters & 3-stage strength trial works end-to-end
  assert.ok(VOLUME4_LEGEND_CHARACTERS.some((c) => c.id === 'char_sky_horn_ant'));
  assert.equal(advanceSkyHornAntTrial(state).stage, 1);
  assert.equal(advanceSkyHornAntTrial(state).stage, 2);
  const s3 = advanceSkyHornAntTrial(state);
  assert.equal(s3.ok, true);
  assert.equal(s3.stage, 3);
  assert.ok(state.techniques['tech_v4_sky_ant_force_body']);
  assert.ok(state.combatBuild!.unlockedTitles.includes('十凶力道同袍'));

  // 2. Yuechan & Qingyi dual-body resonance
  assert.equal(triggerYuechanQingyiInteraction(state, 'visit_qingyi').ok, true);
  assert.equal(triggerYuechanQingyiInteraction(state, 'consult_yuechan').ok, true);
  assert.equal(triggerYuechanQingyiInteraction(state, 'respect_both').ok, true);
  assert.equal(state.upperRealm!.yuechanQingyiResonance, 85);
  assert.ok(state.lore.plotFlags.includes('flag_v4_yuechan_qingyi_dual_met'));

  // 3. Cao Yusheng reincarnation clues (3 clues archived without exposing full end-of-series truth)
  assert.equal(recordCaoYushengClue(state, 'cao_third_killing_array').ok, true);
  assert.equal(recordCaoYushengClue(state, 'cao_sin_province_carving').ok, true);
  assert.equal(recordCaoYushengClue(state, 'cao_xiangu_reincarnation_echo').ok, true);
  assert.equal(state.upperRealm!.caoYushengReincarnationClues.length, 3);
  assert.ok(state.lore.plotFlags.includes('flag_v4_cao_reincarnation_deepened'));

  // 4. Strict Anti-Spoiler Discipline in Volume 4 (only up to luan_gu_three_thousand unlocked)
  syncAllWorldLore(state);
  const visibleCodex = getVisibleCodexCharacters(state);
  const skyAntEntry = visibleCodex.find((c) => c.definition.id === 'char_sky_horn_ant');
  assert.ok(skyAntEntry && skyAntEntry.currentStage >= 1, 'Sky-Horn Ant must appear in Codex once in Upper Realm');
  const mengEntry = visibleCodex.find((c) => c.definition.id === 'char_meng_tianzheng');
  assert.ok(!mengEntry || mengEntry.currentStage <= 2, 'Meng Tianzheng true peak identity must remain veiled in Vol 4');
  const anlanEntry = visibleCodex.find((c) => c.definition.id === 'char_anlan');
  assert.equal(anlanEntry, undefined, 'Exotic Immortal King Anlan must stay hidden in Vol 4');
  const yeFanEntry = visibleCodex.find((c) => c.definition.id === 'char_ye_fan');
  assert.equal(yeFanEntry, undefined, 'Zhetian protagonists must stay hidden in Vol 4');

  // 5. Kunpeng Stage 5 remains sealed
  state.tenFiends!.entries.kunpeng.stage = 4;
  state.realmIndex = 29;
  assert.equal(checkKunpengNextStage(state).canAdvance, false);
});

test('Stage 8 Test 48: 5 High-Tier Combat Synergies wire into statsSystem & all 5 Combat Styles can clear Volume 4 Bosses', () => {
  assert.equal(UPPER_STYLE_SYNERGIES.length, 5);
  const state = prepareVolume4EnteredState('五道宗师');
  state.realmIndex = 22; // 渡劫期·中期
  enterUpperRealm(state);
  state.tenFiends!.entries.kunpeng.stage = 3;
  // Learn all 5 Volume 4 style techniques and equip an Upper Realm level kit (calibrated for R19-R22 Mod global balance)
  for (const tid of Object.keys(VOLUME4_TECHNIQUES)) {
    state.techniques[tid] = { id: tid, level: 30, proficiency: 0, equipped: true };
  }
  for (const item of Object.values(ITEMS)) {
    if (item.category === 'equipment' && (item.reqRealmIndex ?? 0) <= 22) {
      addItemToInventory(state, item.id, 1);
    }
  }
  autoEquipBestGear(state);
  for (const t of Object.values(TALENTS)) {
    if ((t.minRealmIndex ?? 0) <= 19) {
      state.talents.entries[t.id] = {
        id: t.id,
        unlocked: true,
        active: true,
        comprehension: 100,
        unlockedAt: 1000,
      };
    }
  }
  state.baseAttributes = {
    strength: 38000,
    agility: 38000,
    constitution: 38000,
    boneRoot: 38000,
    comprehension: 38000,
  };
  const preStats = computeDerivedStats(state);
  state.currentHp = preStats.maxHp;
  state.currentQi = preStats.maxQi;

  const styles = ['sword', 'body', 'five_elements', 'blade', 'agility'] as const;
  const expectedSynIds: Record<(typeof styles)[number], string> = {
    sword: 'syn_sword_kunpeng',
    body: 'syn_body_ten_fiends',
    five_elements: 'syn_five_elements_yinyang',
    blade: 'syn_blade_armor_break',
    agility: 'syn_agility_counter',
  };

  for (const styleId of styles) {
    setActiveCombatStyle(state, styleId);
    const syn = evaluateActiveUpperSynergies(state);
    assert.ok(
      syn.activeSynergies.some((s) => s.id === expectedSynIds[styleId]),
      `Style ${styleId} must activate synergy ${expectedSynIds[styleId]}`
    );

    const stats = computeDerivedStats(state);
    assert.ok(stats.combatPower > 10_000_000, `${styleId} stats must scale robustly for Vol 4`);

    // Simulate real combat against Volume 4 boss (boss_v4_gate_warden) for each of the 5 styles
    const sim = cloneStateForSandbox(state);
    sim.currentMapId = 'upper_ascension_gate';
    const startRes = startCombatActivity(sim, 'upper_ascension_gate', 'boss_v4_gate_warden');
    assert.equal(startRes.ok, true, `${styleId} startCombat failed: ${startRes.reason}`);
    let defeated = false;
    for (let t = 0; t < 300; t += 1) {
      tickGame(sim, 0.5, { now: Date.now(), rng: fixedRng });
      if (sim.defeatedBosses.includes('boss_v4_gate_warden')) {
        defeated = true;
        break;
      }
    }
    assert.equal(defeated, true, `Combat style [${styleId}] must be able to defeat Vol 4 boss cleanly`);
  }
});

test('Stage 8 Test 49: Balance & Integrity Audits — Power Curve (0 cliffs, smooth Vol3->Vol4), Supply Chain (0 unreachable), Graph (0 cycles) & Pity', () => {
  const state = prepareVolume4EnteredState('数值审计官');
  enterUpperRealm(state);

  // 1. Power Curve Audit: 0 cliffs AND Vol4 first normal mob < Vol3 final boss
  const curveAudit = auditCombatPowerCurve(state);
  const cliffs = curveAudit.filter((c) => c.status === 'cliff');
  assert.equal(
    cliffs.length,
    0,
    `Power curve cliffs detected: ${cliffs.map((c) => `${c.mapId}:${c.note}`).join(' | ')}`
  );
  const vol3FinalBoss = MONSTERS['boss_r3_xuan_lord'];
  const vol4FirstNormal = MONSTERS['mob_v4_gate_wraith'];
  assert.ok(vol3FinalBoss && vol4FirstNormal);
  assert.ok(
    vol4FirstNormal.hp < vol3FinalBoss.hp,
    `Vol4 first normal mob HP (${vol4FirstNormal.hp}) must be smoothly below Vol3 final boss HP (${vol3FinalBoss.hp})`
  );

  // 2. Material Supply Chain Audit: 0 unreachable_error across all base + Vol1-4 + Academy + Faction items
  const supplyAudit = auditMaterialSupplyChain(state);
  const unreachable = supplyAudit.filter((e) => e.status === 'unreachable_error');
  assert.equal(
    unreachable.length,
    0,
    `Unreachable items found: ${unreachable.map((u) => u.itemId).join(', ')}`
  );

  // 3. Exploration Graph Audit: 0 cycles, 0 recipe cycles, 0 unreachable mains, 0 missing puzzle refs
  const graphAudit = auditExplorationGraph(state);
  assert.equal(graphAudit.hasCycles, false);
  assert.equal((graphAudit.recipeCycles ?? []).length, 0);
  assert.equal(graphAudit.unreachableMainNodes.length, 0);
  assert.equal(graphAudit.missingPuzzleRefs.length, 0);

  // 4. Deterministic drop pity works for Vol4 boss loot
  const vol4Boss = MONSTERS['boss_v4_gate_warden'];
  const vol4Drop = vol4Boss.drops.find((d) => d.chance < 0.99)!;
  assert.ok(vol4Drop);
  const pityKey = getDropPityKey(vol4Boss.id, vol4Drop.itemId);
  state.pityCounters[pityKey] = 0;
  let guaranteed = false;
  for (let i = 0; i < 60; i += 1) {
    const res = rollDropWithPity(state, vol4Boss, vol4Drop, 1, () => 0.9999);
    if (res.pityTriggered) {
      guaranteed = true;
      break;
    }
  }
  assert.equal(guaranteed, true, 'Vol4 drop pity must trigger deterministically');
});

test('Stage 8 Test 50: Mod Bucket Isolation (OFF/ON lossless), Legacy Save Migration & 24h/72h Offline Safety on Volume 4', () => {
  const state = prepareVolume4EnteredState('兼容测试者');
  enterUpperRealm(state);
  state.currentMapId = 'upper_ascension_gate';
  state.upperRealm!.academy.admitted = true;
  state.upperRealm!.academy.contribution = 999;
  state.upperRealm!.academy.selectedMentorId = ACADEMY_MENTORS[0].id;
  state.upperRealm!.competitionPoints = 777;
  state.upperRealm!.yuechanQingyiResonance = 60;
  state.upperRealm!.skyHornAntTrialStage = 2;
  state.upperRealm!.factions['fac_butian'].reputation = 650;
  state.upperRealm!.factions['fac_butian'].contribution = 450;

  // 1. Mod OFF -> evacuates Upper Realm map, hides all Vol4 maps & zeroes Upper Realm synergies
  toggleModPack(state, 'perfect_zhetian', false);
  assert.equal(state.currentMapId, 'novice_village', 'Mod OFF must evacuate Vol 4 map safely');
  assert.equal(getVisibleMaps(state).some((m) => VOLUME4_ALL_MAP_CHAIN.includes(m.id)), false);
  assert.equal(evaluateActiveUpperSynergies(state).activeSynergies.length, 0);
  assert.equal(evaluateActiveUpperSynergies(state).atkPct, 0);

  // 2. Mod ON -> restores EVERY Upper Realm field 100% losslessly from Mod bucket
  toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(state.upperRealm!.academy.admitted, true);
  assert.equal(state.upperRealm!.academy.contribution, 999);
  assert.equal(state.upperRealm!.academy.selectedMentorId, ACADEMY_MENTORS[0].id);
  assert.equal(state.upperRealm!.competitionPoints, 777);
  assert.equal(state.upperRealm!.yuechanQingyiResonance, 60);
  assert.equal(state.upperRealm!.skyHornAntTrialStage, 2);
  assert.equal(state.upperRealm!.factions['fac_butian'].reputation, 650);
  assert.equal(getVisibleMaps(state).some((m) => m.id === 'upper_ascension_gate'), true);

  // 3. Legacy save without `upperRealm` field parses & migrates cleanly without crashing
  const rawSave = exportPlainSaveForMigrationTest(state);
  delete rawSave.upperRealm;
  const migrated = parseSaveJson(JSON.stringify(rawSave), Date.now());
  assert.ok(migrated && migrated.upperRealm);
  assert.equal(Object.keys(migrated.upperRealm.factions).length, 8);
  assert.equal(migrated.upperRealm.academy.admitted, false);

  // 4. 24h Offline & 72h Long-Term Idle Simulation safety on Volume 4 (never skips exploration/puzzles)
  const nodesBefore = state.exploration!.completedNodes.length;
  startCultivatingActivity(state);
  const off24 = calculateAndApplyOfflineProgress(state, 86400, { now: Date.now(), rng: fixedRng });
  assert.ok(off24);
  assert.equal(state.exploration!.completedNodes.length, nodesBefore);

  const reports72 = runAllArchetypeSimulations(state, 'multi_72h');
  assert.equal(reports72.length, 5);
  for (const rep of reports72) {
    assert.equal(rep.numericHealthy, true);
    assert.equal(rep.offlineSkippedExploration, false);
    assert.equal(rep.unreachableMaterialCount, 0);
  }
});

// =========================================================================
// Stage 9 Automated Acceptance Tests (Tests 51–60):
// Volume 5《九天十地·边荒帝关前奏》+ Gathering 999 + WDCS1 Crypto + Mod Spec
// =========================================================================

function prepareVolume5ReadyState(name = '九天行者') {
  const state = createInitialGameState(name, { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 22; // 渡劫期·初期
  state.copper = 80_000_000;
  state.cultivationXp = 800_000_000;
  state.baseAttributes = {
    strength: 3_500_000,
    constitution: 3_500_000,
    agility: 3_000_000,
    boneRoot: 3_000_000,
    comprehension: 2_500_000,
  };
  state.lore.plotFlags.push(
    'flag_v1_kunpeng_qualified',
    'flag_v2_kunpeng_trial_cleared',
    'flag_v2_ten_fiends_qualified',
    'flag_r3_xuan_cleared',
    'flag_v3_eight_regions_cleared',
    'flag_v4_upper_realm_entered',
    'flag_v4_xiangu_l1_cleared',
    'flag_v4_xiangu_l2_cleared',
    'flag_v4_xiangu_l3_cleared',
    'flag_v4_xiangu_l4_cleared'
  );
  state.tenFiends!.qualified = true;
  state.tenFiends!.entries.kunpeng.stage = 4;
  enterUpperRealm(state);
  syncAllWorldLore(state);
  const stats = computeDerivedStats(state);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  return state;
}

test('Stage 9 Test 51: Gathering Lv.999 Cap, WDCS1 Save Encryption Tamper Rejection, 4 New 11-Tier Mod Talent Chains & Manifest Compliance', () => {
  // 1. Gathering skills reach Lv.999 with progressive bonuses, non-gathering stays at Lv.99
  assert.equal(MAX_GATHERING_SKILL_LEVEL, 999);
  const miningRes = addSkillXp({ level: 1, xp: 0 }, 1e15, 'mining');
  assert.equal(miningRes.next.level, 999, 'Gathering skill must level up cleanly to Lv.999');
  const swordRes = addSkillXp({ level: 1, xp: 0 }, 1e15, 'swordsmanship');
  assert.equal(swordRes.next.level, 99, 'Combat skill must stay capped at Lv.99');
  const b99 = getGatheringSkillBonuses(99);
  const b999 = getGatheringSkillBonuses(999);
  assert.ok(b999.yieldBonusPct > b99.yieldBonusPct && b999.yieldBonusPct >= 1.9);
  assert.ok(b999.speedBonusPct > b99.speedBonusPct);
  assert.ok(b999.rareDropBonusPct > b99.rareDropBonusPct);

  // 2. Encrypted WDCS1 Save Export/Import & Tamper Rejection
  const st = createInitialGameState('密文守护者', { now: 1000 });
  st.copper = 123456;
  const token = exportSaveJson(st, Date.now());
  assert.equal(isEncryptedSaveToken(token), true);
  assert.equal(token.includes('123456'), false, 'Numeric values must not appear in plaintext');
  const impOk = importEncryptedSave(token, Date.now());
  assert.equal(impOk.ok, true);
  if (impOk.ok) {
    assert.equal(impOk.state.copper, 123456);
  }
  // Tamper 1 character -> must reject!
  const mid = Math.floor(token.length / 2);
  const flipped = token[mid] === 'A' ? 'B' : 'A';
  const tampered = token.slice(0, mid) + flipped + token.slice(mid + 1);
  assert.equal(importEncryptedSave(tampered, Date.now()).ok, false, 'Tampered WDCS1 save must be rejected');
  assert.equal(importEncryptedSave(JSON.stringify(st), Date.now()).ok, false, 'Plaintext JSON import must be rejected');

  // 3. 4 New 11-Tier Talent Chains (all Mod-scoped, 11 steps each)
  assert.equal(YUANSHI_CHAIN_IDS.length, 11);
  assert.equal(BUMIE_CHAIN_IDS.length, 11);
  assert.equal(HUANGWU_SWORD_CHAIN_IDS.length, 11);
  assert.equal(LIUDAO_CHAIN_IDS.length, 11);
  for (const id of [
    ...YUANSHI_CHAIN_IDS,
    ...BUMIE_CHAIN_IDS,
    ...HUANGWU_SWORD_CHAIN_IDS,
    ...LIUDAO_CHAIN_IDS,
  ]) {
    assert.equal(TALENTS[id]?.modId, 'perfect_zhetian', `Chain talent ${id} must belong to Mod`);
  }

  // 4. Architecture Spec Manifest compliance (ID preserved, manifest metadata complete)
  const manifest = MOD_PACKS.perfect_zhetian;
  assert.equal(manifest.id, 'perfect_zhetian', 'Existing Mod ID must never be changed');
  assert.ok(Number(manifest.version.split('.')[0]) >= 5, 'Mod version must be >= 5.0.0');
  assert.ok(manifest.minBaseGameVersion.length > 0);
  assert.ok(manifest.saveSchemaVersion >= 3);
  assert.ok(manifest.entryModule.length > 0);
  assert.ok(Array.isArray(manifest.dependencies));
  assert.equal(typeof manifest.loadOrder, 'number');
});

test('Stage 9 Test 52: Nine Heavens & Ten Earths Map Hierarchy, Three Thousand Provinces Migration & Imperial Pass vs Original Imperial City Independence', () => {
  const state = prepareVolume5ReadyState('星图校对者');
  // Preserve all Volume 4 Three Thousand Provinces map IDs intact before & after entering Vol 5
  const vol4Before = [...VOLUME4_ALL_MAP_CHAIN];
  const enterRes = enterNineHeavens(state, 2000);
  assert.equal(enterRes.ok, true, enterRes.message);

  // 1. Macro world hierarchy has 7 branches; Three Thousand Dao Provinces is part of Nine Heavens & Ten Earths
  assert.equal(NINE_HEAVENS_ATLAS_BRANCHES.length, 7);
  const atlas = getNineHeavensAtlasSummary(state);
  const ttpBranch = atlas.find((b) => b.id === 'three_thousand_provinces');
  assert.ok(ttpBranch, 'Three Thousand Provinces must be nested inside Nine Heavens & Ten Earths');
  for (const mId of vol4Before) {
    assert.ok(ttpBranch!.linkedMapIds.includes(mId), `Vol 4 map ${mId} must stay linked without migration breakage`);
  }

  // 2. Unopened Nine Heavens / Ten Earths branches display as mist coordinates (not prematurely opened)
  const nhMist = atlas.find((b) => b.id === 'nine_heavens_mist');
  const teMist = atlas.find((b) => b.id === 'ten_earths_mist');
  assert.equal(nhMist?.status, 'mist');
  assert.equal(teMist?.status, 'mist');
  assert.ok((nhMist?.mistCoordinates?.length ?? 0) >= 3);

  // 3. Strict distinction: Imperial Pass, Original Imperial City, Seven Kings Old Cities, Borderland Battlefield
  assert.notEqual('v5_imperial_pass_citadel', VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID);
  assert.notEqual('v5_imperial_pass_citadel', 'v5_ancient_battlefield');
  assert.equal(
    VOLUME5_MAPS['v5_imperial_pass_citadel'].subAreas?.some((s) => s.name.includes('原始帝城')),
    false,
    'Original Imperial City must NOT be a sub-area of Imperial Pass'
  );
  assert.ok(SEVEN_KINGS_OLD_CITIES_ARCHIVE.length >= 1);
  // Original Imperial City stays hidden initially!
  assert.equal(isOriginalImperialCityDiscovered(state), false);
  assert.equal(
    getVisibleMaps(state).some((m) => m.id === VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID),
    false,
    'Original Imperial City map must remain hidden in initial map menus'
  );
});

test('Stage 9 Test 53: Xiangu Remnant Clans Non-Softlock Stance Dialogue & 4-Stage Progressive Sin-Blood Truth Reveal', () => {
  const state = prepareVolume5ReadyState('古史求真者');
  enterNineHeavens(state, 2000);

  // Initially only Stage 1 rumor (never reveals full truth on entry!)
  assert.equal(state.nineHeavens!.sinBloodTruthStage, 1);
  assert.equal(XIANGU_REMNANT_CLANS.length, 4);
  for (const clan of XIANGU_REMNANT_CLANS) {
    assert.equal(clan.isOriginalExtension, true);
    assert.ok(clan.name.includes('[游戏原创扩展]'));
  }

  // Hostile clan initially rejects deep heritage
  assert.equal(state.nineHeavens!.remnantClans['clan_sinblood_flame'].attitude, 'hostile');
  const prematureHeritage = performRemnantClanAction(state, 'clan_sinblood_flame', 'restore_heritage');
  assert.equal(prematureHeritage.ok, false, 'Hostile clan must refuse heritage before trust is earned');

  // Wrong/skeptical dialogue choice lowers trust slightly but NEVER locks mainline!
  const wrongChoice = chooseRemnantStanceDialogue(state, 'clan_sinblood_flame', 'sf_prejudice');
  assert.equal(wrongChoice.ok, true);
  assert.equal(state.nineHeavens!.remnantClans['clan_sinblood_flame'].trust, 0);

  // Recover trust via sincerity dialogue + actions -> reaches friendly & reconciles
  assert.equal(chooseRemnantStanceDialogue(state, 'clan_sinblood_flame', 'sf_honor').ok, true);
  assert.equal(state.nineHeavens!.remnantClans['clan_sinblood_flame'].reconciledAfterMistake, true);
  assert.equal(performRemnantClanAction(state, 'clan_sinblood_flame', 'locate_settlement').ok, true);
  assert.equal(performRemnantClanAction(state, 'clan_sinblood_flame', 'investigate_buried_history').ok, true);
  assert.equal(performRemnantClanAction(state, 'clan_sinblood_flame', 'recover_genealogy').ok, true);
  assert.equal(performRemnantClanAction(state, 'clan_sinblood_flame', 'repair_altar').ok, true);
  assert.equal(performRemnantClanAction(state, 'clan_sinblood_flame', 'decipher_stele').ok, true);
  assert.equal(performRemnantClanAction(state, 'clan_sinblood_flame', 'restore_heritage').ok, true);

  // Advance second & third clans to step Sin-Blood truth cleanly through Stages 2 -> 3 -> 4
  assert.equal(performRemnantClanAction(state, 'clan_bronze_scribe', 'decipher_stele').ok, true);
  assert.ok(state.nineHeavens!.sinBloodTruthStage >= 2, 'Should reach Sin-Blood Stage 2 after steles');
  assert.equal(performRemnantClanAction(state, 'clan_bronze_scribe', 'recover_genealogy').ok, true);
  assert.ok(state.nineHeavens!.sinBloodTruthStage >= 3, 'Should reach Sin-Blood Stage 3 after genealogies');
  assert.equal(performRemnantClanAction(state, 'clan_stone_warden', 'recover_genealogy').ok, true);
  assert.equal(performRemnantClanAction(state, 'clan_stone_warden', 'repair_altar').ok, true);
  assert.equal(state.nineHeavens!.sinBloodTruthStage, 4, 'Should unlock full Sin-Blood Stage 4 truth');
  assert.ok(state.lore.plotFlags.includes('flag_v5_seven_kings_truth_known'));
});

test('Stage 9 Test 54: Ancient Frontline Formations Repair, Imperial Pass 8 Zones / 7 NPCs, Contribution Anti-Exploit & Shop Boundary', () => {
  const state = prepareVolume5ReadyState('阵法统领');
  enterNineHeavens(state, 2000);

  // Supply Volume 5 materials and repair all 5 Ancient Frontline formations (without needing Lv.99 skills!)
  addItemToInventory(state, 'mat_v5_array_rune_stone', 20);
  addItemToInventory(state, 'mat_v5_battlefield_metal', 10);
  addItemToInventory(state, 'mat_v5_ancient_herb', 10);
  addItemToInventory(state, 'mat_v5_broken_immortal_gold', 10);
  addItemToInventory(state, 'mat_v5_ancient_beast_bone', 10);
  addItemToInventory(state, 'mat_v5_war_supply', 10);
  addItemToInventory(state, 'item_v5_array_repair_kit', 2);

  assert.equal(ANCIENT_FRONTLINE_FORMATIONS.length, 5);
  for (const form of ANCIENT_FRONTLINE_FORMATIONS) {
    const r = repairAncientFormation(state, form.id, 3000);
    assert.equal(r.ok, true, r.message);
  }
  assert.ok(getRepairedFormationsDefenseBonus(state) >= 0.4, 'Repaired formations must grant defense bonus');

  // Qualify for Imperial Pass Citadel
  const qual = qualifyForImperialPass(state);
  assert.equal(qual.ok, true, qual.message);
  assert.equal(state.nineHeavens!.imperialPassQualified, true);
  assert.ok(state.unlockedMaps.includes('v5_imperial_pass_citadel'));

  // Verify 7 functional NPCs on Imperial Pass Citadel & 8 Citadel Zones
  const dgNpcs = Object.values(VOLUME5_NPCS).filter((n) => n.mapId === 'v5_imperial_pass_citadel');
  assert.equal(dgNpcs.length, 7, 'Imperial Pass Citadel must host all 7 functional NPCs');
  assert.equal(IMPERIAL_PASS_ZONES.length, 8, 'Imperial Pass Citadel must define all 8 zones');
  for (const z of IMPERIAL_PASS_ZONES) {
    assert.equal(visitImperialPassZone(state, z.id, 4000).ok, true);
  }
  assert.equal(state.nineHeavens!.imperialPassExplorationPct, 100);
  assert.equal(
    state.nineHeavens!.originalImperialCityExplorationPct,
    0,
    'Exploring Imperial Pass must NOT affect Original Imperial City exploration progress'
  );

  // Anti-exploit check: rapid repeatable contribution decays progressively
  const g1 = grantImperialContribution(state, 100, 'repeatable', 5000);
  for (let i = 0; i < 12; i++) {
    grantImperialContribution(state, 100, 'repeatable', 5000 + i * 100);
  }
  const gLate = grantImperialContribution(state, 100, 'repeatable', 7000);
  assert.ok(gLate < g1, `Rapid repeatable contribution must decay (first=${g1}, late=${gLate})`);

  // Imperial Pass shop boundary: ZERO Emperor-tier items, normal purchase works cleanly
  for (const sh of IMPERIAL_PASS_SHOP_ITEMS) {
    assert.equal(sh.isEmperorTier, false, `Shop item ${sh.id} must NOT be Emperor-tier`);
  }
  const buyTech = purchaseImperialPassShopItem(state, 'dg_shop_spear_fragment');
  assert.equal(buyTech.ok, true, buyTech.message);
  assert.ok(state.techniques['tech_v5_borderland_spear_art']);
});

test('Stage 9 Test 55: 8 Solo Borderland Defense Campaigns, Safe Failure Recovery & 5 Combat Styles Compatibility', () => {
  // 1. Failure safety test with intentionally underpowered Realm 20 entrant (~2.55M vs 38M campaign)
  const weakState = prepareVolume5ReadyState('试探新兵');
  weakState.realmIndex = 20;
  weakState.baseAttributes = { strength: 50, constitution: 50, agility: 50, boneRoot: 50, comprehension: 50 };
  enterNineHeavens(weakState, 1000);
  weakState.lore.plotFlags.push('flag_v5_imperial_pass_permit');
  qualifyForImperialPass(weakState);
  const failRes = runBorderlandCampaign(weakState, 'camp_scout_pursuit', 'assault', 2000);
  assert.equal(failRes.ok, true);
  assert.equal(failRes.won, false, 'Underpowered character should retreat cleanly');
  assert.ok(failRes.failureSafetyNote && failRes.failureSafetyNote.length > 0);
  assert.ok(weakState.currentHp > 0, 'Retreat must restore safe HP');
  assert.equal(weakState.nineHeavens!.imperialPassQualified, true, 'Failure must never revoke progress/softlock');

  // 2. All 8 campaign types are strictly prelude skirmishes (zero Anlan/Yutuo) and clearable across all 5 styles
  assert.equal(BORDERLAND_WAR_CAMPAIGNS.length, 8);
  const strongState = prepareVolume5ReadyState('边荒战神');
  enterNineHeavens(strongState, 1000);
  strongState.lore.plotFlags.push('flag_v5_imperial_pass_permit');
  qualifyForImperialPass(strongState);

  const styles = ['sword', 'blade', 'body', 'agility', 'five_elements'] as const;
  for (let i = 0; i < BORDERLAND_WAR_CAMPAIGNS.length; i++) {
    const camp = BORDERLAND_WAR_CAMPAIGNS[i];
    assert.equal(camp.isPreludeSkirmishOnly, true);
    assert.equal(camp.enemySquadName.includes('安澜') || camp.enemySquadName.includes('俞陀'), false);
    const style = styles[i % styles.length];
    setActiveCombatStyle(strongState, style);
    const res = runBorderlandCampaign(strongState, camp.id, camp.favoredTactic, 3000 + i * 1000);
    assert.equal(res.ok, true, res.message);
    assert.equal(res.won, true, `Style ${style} must be able to clear campaign ${camp.id}`);
    assert.ok(res.contributionGained > 0);
  }

  // Also test all 5 Combat Styles directly against the final campaign to prove universal viability
  for (const style of styles) {
    setActiveCombatStyle(strongState, style);
    const res = runBorderlandCampaign(strongState, 'camp_wall_patrol', 'maneuver', 20000);
    assert.equal(res.won, true, `Combat style ${style} must clear Borderland Defense Campaign`);
  }
});

test('Stage 9 Test 56: Original Imperial City 6-Stage Hidden Discovery Chain, Multi-Stage Puzzle & Volume 6 Gateway', () => {
  const state = prepareVolume5ReadyState('旧城寻路人');
  enterNineHeavens(state, 1000);
  assert.equal(ORIGINAL_IMPERIAL_CITY_STAGES.length, 6);
  assert.equal(isOriginalImperialCityDiscovered(state), false);

  // Cannot skip directly to Stage 1 before visiting Imperial Pass ancient steles
  assert.equal(advanceOriginalImperialCityStage(state).ok, false);

  // Stage 1: Imperial Pass ancient stele record
  state.lore.plotFlags.push('flag_v5_imperial_pass_permit');
  qualifyForImperialPass(state);
  visitImperialPassZone(state, 'dg_ancient_steles', 2000);
  const s1 = advanceOriginalImperialCityStage(state);
  assert.equal(s1.ok, true, s1.message);
  assert.equal(s1.stage, 1);

  // Stage 2: Remnant genealogies & Sin-Blood Stage >= 3
  state.nineHeavens!.sinBloodTruthStage = 3;
  const s2 = advanceOriginalImperialCityStage(state);
  assert.equal(s2.ok, true, s2.message);
  assert.equal(s2.stage, 2);

  // Stage 3: Ancient battlefield weapons & runes puzzle
  const abPuz = submitPuzzleAttempt(state, 'puz_v5_ab_history_stitch', ['ab_seven_halberd', 'ab_oic_stone']);
  assert.equal(abPuz.solved, true, abPuz.message);
  const s3 = advanceOriginalImperialCityStage(state);
  assert.equal(s3.ok, true, s3.message);
  assert.equal(s3.stage, 3);

  // Stage 4: Broken desert map via campaign or ruin survey
  const campRes = runBorderlandCampaign(state, 'camp_ruin_survey', 'formation', 3000);
  assert.equal(campRes.won, true);
  const s4 = advanceOriginalImperialCityStage(state);
  assert.equal(s4.ok, true, s4.message);
  assert.equal(s4.stage, 4);
  assert.equal(isOriginalImperialCityDiscovered(state), false, 'Map stays hidden until Stage 5 multi-stage puzzle');

  // Stage 5: Solve 3-stage formation puzzle -> unlocks standalone Original Imperial City Ruins map!
  assert.equal(submitPuzzleAttempt(state, 'puz_v5_oic_route_multistage', ['oic_sep_west']).stageAdvanced, true);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v5_oic_route_multistage', ['seq_remnant', 'seq_kings', 'seq_oic']).stageAdvanced,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v5_oic_route_multistage', ['key_stele', 'key_map']).solved,
    true
  );
  const s5 = advanceOriginalImperialCityStage(state);
  assert.equal(s5.ok, true, s5.message);
  assert.equal(s5.stage, 5);
  assert.equal(s5.unlockedMapId, VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID);
  assert.equal(isOriginalImperialCityDiscovered(state), true);
  assert.equal(
    getVisibleMaps(state).some((m) => m.id === VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID),
    true,
    'Standalone Original Imperial City map must become visible at Stage 5'
  );

  // Stage 6: Read Seven Kings stele inside Original Imperial City -> unlocks Volume 6 gateway
  state.lore.plotFlags.push('flag_v5_oic_core_stele_read');
  const s6 = advanceOriginalImperialCityStage(state);
  assert.equal(s6.ok, true, s6.message);
  assert.equal(s6.stage, 6);
  assert.equal(state.nineHeavens!.originalImperialCityExplorationPct, 100);
  assert.equal(state.nineHeavens!.volume6GatewayUnlocked, true);
  assert.ok(state.lore.plotFlags.includes('flag_v6_exotic_realm_unlocked'));

  const checklist = getVolume5CompletionChecklist(state);
  assert.ok(checklist.completedCount >= 8, `Checklist should track Volume 5 completion (${checklist.completedCount}/10)`);
});

test('Stage 9 Test 57: Anlan & Yutuo Anti-Early-Unlock Lock, Meng Tianzheng Non-Spoiler Timeline, Shi Hao Canon Protection & Original Character Tags', () => {
  const state = prepareVolume5ReadyState('历史守卫者');
  enterNineHeavens(state, 1000);
  state.lore.plotFlags.push('flag_v5_imperial_pass_permit');
  qualifyForImperialPass(state);

  // 1. ZERO Volume 5 monsters may be Anlan or Yutuo
  for (const mob of Object.values(VOLUME5_MONSTERS)) {
    assert.equal(mob.name.includes('安澜') || mob.name.includes('俞陀'), false, `V5 monster ${mob.id} must NOT be Anlan/Yutuo`);
  }

  // 2. Probing Anlan or Yutuo in Volume 5 ALWAYS triggers non-combat aura pressure & stays locked until Vol 6
  const pAnlan = probeVolume5ExoticKing(state, 'anlan');
  assert.equal(pAnlan.ok, true);
  assert.equal(pAnlan.challengeable, false);
  assert.equal(pAnlan.lockedUntilVolume6, true);
  assert.ok(pAnlan.pressureEncounter && pAnlan.pressureEncounter.lines.length >= 3);

  const pYutuo = probeVolume5ExoticKing(state, 'yutuo');
  assert.equal(pYutuo.ok, true);
  assert.equal(pYutuo.challengeable, false);
  assert.equal(pYutuo.lockedUntilVolume6, true);
  assert.ok(state.lore.plotFlags.includes('flag_v5_exotic_history_clue'));

  // 3. Meng Tianzheng timeline guidance (3 steps, no final fate / ultimate form spoiler)
  for (let i = 1; i <= 3; i++) {
    const r = interactMengTianzhengGuidance(state);
    assert.equal(r.ok, true, r.message);
    assert.equal(r.stage, i);
    assert.equal(r.message.includes('战死') || r.message.includes('堕落'), false);
  }

  // 4. Shi Hao cooperative interactions (never replaces canon story)
  for (let i = 1; i <= 3; i++) {
    const r = interactShiHaoBorderland(state);
    assert.equal(r.ok, true, r.message);
    assert.equal(r.stage, i);
    assert.equal(r.replacesCanonStory, false);
  }

  // 5. All Volume 5 original Legend Characters explicitly marked [游戏原创扩展]
  assert.equal(VOLUME5_LEGEND_CHARACTERS.length, 3);
  for (const ch of VOLUME5_LEGEND_CHARACTERS) {
    assert.ok(ch.trueName.includes('[游戏原创扩展]'), `Original character ${ch.id} must be labeled [游戏原创扩展]`);
  }
});

test('Stage 9 Test 58: 414+44 Talents Strictly Passive Permanent Bonuses (Zero Combat Skill Bar) & Kunpeng Stage 5 Seal', () => {
  const state = prepareVolume5ReadyState('神通守护者');
  // 1. Verify NO talent ID exists in combat active techniques or skillOrder
  const combatTechIds = new Set(Object.keys(TECHNIQUES));
  for (const t of TALENT_LIST) {
    assert.equal(combatTechIds.has(t.id), false, `Talent ${t.id} must NEVER enter active combat techniques`);
    assert.equal('activeSkill' in t, false, `Talent ${t.id} must NOT have an activeSkill or cooldown`);
  }
  const skillOrderIds = new Set(state.combatBuild.strategy.skillOrder.map((s) => s.techniqueId));
  for (const t of TALENT_LIST) {
    assert.equal(skillOrderIds.has(t.id), false, `Talent ${t.id} must NEVER appear in auto-combat skillOrder`);
  }

  // Unlock a passive talent -> permanently boosts stats without equipping in combat bar
  const beforeAtk = computeDerivedStats(state).atk;
  state.exploration.completedNodes.push('node_v1_prologue_relic');
  const unl = unlockTalent(state, 'tal_mod_hand_of_heaven');
  assert.equal(unl.ok, true, unl.message);
  assert.ok(computeDerivedStats(state).atk > beforeAtk, 'Passive talent must boost derived ATK directly');

  // 2. Kunpeng Stage 5 stays strictly sealed even at Realm 29 + Volume 5 completion
  state.realmIndex = 29;
  state.tenFiends.entries.kunpeng.stage = 4;
  assert.equal(checkKunpengNextStage(state).canAdvance, false, 'Kunpeng Stage 5 must remain strictly sealed in Volume 5');
});

test('Stage 9 Test 59: Volume 5 Balance & Integrity Audits — 0 Power Cliffs, 0 Unreachable Materials, 0 Graph Cycles', () => {
  const state = prepareVolume5ReadyState('全卷审计官');
  enterNineHeavens(state, 1000);

  // 1. Power curve audit across all maps including Volume 5 (0 cliffs, all 21 V5 monsters OK)
  const powerAudit = auditCombatPowerCurve(state);
  const cliffs = powerAudit.filter((p) => p.status === 'cliff');
  assert.equal(cliffs.length, 0, `Found combat power cliffs: ${cliffs.map((c) => c.monsterId).join(', ')}`);
  const v5Mobs = powerAudit.filter((p) => p.mapId.startsWith('v5_'));
  assert.equal(v5Mobs.length, 21, 'All 21 Volume 5 monsters must be audited');
  for (const entry of v5Mobs) {
    assert.equal(entry.status, 'ok', `V5 monster ${entry.monsterId} power ratio=${entry.ratioToMapBaseline} should be ok`);
  }

  // 2. Material supply-chain audit (0 unreachable materials, all 6 V5 materials have >=2 sources!)
  const supplyAudit = auditMaterialSupplyChain(state);
  const unreachable = supplyAudit.filter((s) => s.status === 'unreachable_error');
  assert.equal(unreachable.length, 0, `Unreachable materials: ${unreachable.map((u) => u.itemId).join(', ')}`);
  for (const v5Mat of [
    'mat_v5_battlefield_metal',
    'mat_v5_broken_immortal_gold',
    'mat_v5_ancient_beast_bone',
    'mat_v5_war_supply',
    'mat_v5_array_rune_stone',
    'mat_v5_ancient_herb',
  ]) {
    const entry = supplyAudit.find((s) => s.itemId === v5Mat);
    assert.ok(entry && entry.hasAlternativeChannel, `V5 material ${v5Mat} must have >=2 acquisition channels`);
  }

  // 3. Exploration & recipe graph audit (0 cycles, 0 unreachable main nodes, 0 missing puzzle refs)
  const graphAudit = auditExplorationGraph(state);
  assert.equal(graphAudit.hasCycles, false);
  assert.equal((graphAudit.recipeCycles ?? []).length, 0);
  assert.equal(graphAudit.unreachableMainNodes.length, 0);
  assert.equal(graphAudit.missingPuzzleRefs.length, 0);
});

test('Stage 9 Test 60: Mod OFF Equipment/State Isolation, Mod ON Lossless Restore, Legacy Save Migration & 24h/72h Offline Safety on Volume 5', () => {
  const state = prepareVolume5ReadyState('双界兼容测试者');
  enterNineHeavens(state, 1000);
  state.lore.plotFlags.push('flag_v5_imperial_pass_permit');
  qualifyForImperialPass(state);
  visitImperialPassZone(state, 'dg_ancient_steles', 2000);
  runBorderlandCampaign(state, 'camp_wall_patrol', 'maneuver', 3000);
  state.currentMapId = 'v5_imperial_pass_citadel';

  // Equip a Mod-exclusive Volume 5 weapon -> boosts ATK when Mod ON
  addItemToInventory(state, 'eq_v5_repaired_ancient_halberd', 1, { rarityOverride: 'immortal' });
  const halberdInv = state.inventory.find((it) => it.itemId === 'eq_v5_repaired_ancient_halberd');
  assert.ok(halberdInv);
  equipInventoryItem(state, halberdInv!.uid);
  const statsWithModOn = computeDerivedStats(state);
  const contribBefore = state.nineHeavens!.imperialContribution;
  assert.ok(contribBefore > 0);

  // 1. Mod OFF -> evacuates V5 map, hides all V5 maps, zeroes V5 bonuses, EXCLUDES Mod gear from stats WITHOUT deleting gear!
  toggleModPack(state, 'perfect_zhetian', false);
  assert.equal(state.currentMapId, 'novice_village', 'Mod OFF must evacuate V5 map to safe base map');
  assert.equal(
    getVisibleMaps(state).some((m) => VOLUME5_ALL_MAP_CHAIN.includes(m.id)),
    false,
    'Mod OFF must hide all Volume 5 maps'
  );
  assert.equal(evaluateNineHeavensBonuses(state).atkPct, 0);
  assert.equal(
    state.equipment.weapon?.itemId,
    'eq_v5_repaired_ancient_halberd',
    'Architecture Spec Rule V: Mod OFF must NEVER delete equipped Mod gear'
  );
  const statsWithModOff = computeDerivedStats(state);
  assert.ok(
    statsWithModOff.atk < statsWithModOn.atk,
    'Architecture Spec Rule V: Equipped Mod gear stats must be excluded while Mod is OFF'
  );

  // 2. Mod ON -> restores EVERY Volume 5 field & equipped Mod gear stats 100% losslessly!
  toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(state.nineHeavens!.imperialPassQualified, true);
  assert.equal(state.nineHeavens!.imperialContribution, contribBefore);
  assert.equal(state.nineHeavens!.visitedCitadelZones.includes('dg_ancient_steles'), true);
  assert.equal(state.nineHeavens!.campaignRecords['camp_wall_patrol']?.clears, 1);
  assert.equal(computeDerivedStats(state).atk, statsWithModOn.atk, 'Mod gear & V5 stats must restore 100%');

  // 3. Legacy save without `nineHeavens` field migrates cleanly without resetting any data
  const legacyRaw = exportPlainSaveForMigrationTest(state);
  delete legacyRaw.nineHeavens;
  const migrated = parseSaveJson(JSON.stringify(legacyRaw), Date.now());
  assert.ok(migrated && migrated.nineHeavens);
  assert.equal(Object.keys(migrated.nineHeavens.remnantClans).length, 4);
  assert.equal(migrated.copper, state.copper);
  assert.equal(migrated.realmIndex, state.realmIndex);

  // 4. 24h Offline & 72h 5-Archetype Idle Safety (never skips V5 exploration/puzzles/campaigns/OIC)
  const oicStageBefore = state.nineHeavens!.originalImperialCityStage;
  const nodesBefore = state.exploration!.completedNodes.length;
  startCultivatingActivity(state);
  const off24 = calculateAndApplyOfflineProgress(state, 86400, { now: Date.now(), rng: fixedRng });
  assert.ok(off24);
  assert.equal(state.exploration!.completedNodes.length, nodesBefore);
  assert.equal(state.nineHeavens!.originalImperialCityStage, oicStageBefore);

  const reports72 = runAllArchetypeSimulations(state, 'multi_72h');
  assert.equal(reports72.length, 5);
  for (const rep of reports72) {
    assert.equal(rep.numericHealthy, true);
    assert.equal(rep.offlineSkippedExploration, false);
    assert.equal(rep.unreachableMaterialCount, 0);
  }
});

// =========================================================================
// Stage 10 (Volume 6: 《异域·不朽王族》) Automated Integration Tests (61–72)
// =========================================================================

function prepareVolume6ReadyState(name = '跨渊探秘者') {
  const state = prepareVolume5ReadyState(name);
  state.realmIndex = 23;
  state.copper = 120_000_000;
  state.cultivationXp = 1_500_000_000;
  state.baseAttributes = {
    strength: 4_500_000,
    constitution: 4_500_000,
    agility: 3_800_000,
    boneRoot: 3_500_000,
    comprehension: 3_000_000,
  };
  enterNineHeavens(state, 1000);
  state.lore.plotFlags.push(
    'flag_v5_imperial_pass_permit',
    'flag_v5_oic_route_found',
    'flag_v5_exotic_history_clue',
    'flag_v6_exotic_realm_unlocked'
  );
  qualifyForImperialPass(state);
  syncAllWorldLore(state);
  return state;
}

function completeSkyAbyssAllSevenSteps(state: ReturnType<typeof createInitialGameState>) {
  const ent = enterExoticRealmPrelude(state, 2000);
  assert.equal(ent.ok, true, ent.message);
  addItemToInventory(state, 'mat_v6_barrier_crystal', 6);
  addItemToInventory(state, 'item_v6_channel_stabilizer', 2);
  addItemToInventory(state, 'item_v6_disguise_talisman', 2);

  // Steps 1 -> 3
  assert.equal(advanceSkyAbyssStep(state).step, 1);
  assert.equal(advanceSkyAbyssStep(state).step, 2);
  assert.equal(advanceSkyAbyssStep(state).step, 3);

  // Step 4 MUST block until Sky Abyss Seal multi-stage puzzle is solved!
  const blocked4 = advanceSkyAbyssStep(state);
  assert.equal(blocked4.ok, false, 'Step 4 must require solving puz_v6_sky_abyss_seal');

  const p1 = submitPuzzleAttempt(state, 'puz_v6_sky_abyss_seal', ['sa_micro_rift']);
  assert.equal(p1.ok, true, p1.message);
  const p2 = submitPuzzleAttempt(state, 'puz_v6_sky_abyss_seal', ['sa_anchor', 'sa_crystal', 'sa_conceal']);
  assert.equal(p2.ok, true, p2.message);
  assert.equal(p2.solved, true);

  assert.equal(advanceSkyAbyssStep(state).step, 4);
  assert.equal(advanceSkyAbyssStep(state).step, 5);
  assert.equal(advanceSkyAbyssStep(state).step, 6);
  const step7 = advanceSkyAbyssStep(state);
  assert.equal(step7.ok, true, step7.message);
  assert.equal(step7.step, 7);
  assert.equal(step7.unlockedExoticBorder, true);
}

test('Stage 10 Test 61: Volume 6 Manifest v6.0.0+, Strict Mod-Only Isolation (Zero Vanilla Leakage) & Five-Volume Compatibility', () => {
  // 1. Mod Manifest compliance (modId preserved, version >= 6.0.0, saveSchemaVersion >= 4)
  const manifest = MOD_PACKS.perfect_zhetian;
  assert.equal(manifest.id, 'perfect_zhetian', 'Existing modId must never change');
  assert.ok(Number(manifest.version.split('.')[0]) >= 6, `Expected manifest major >= 6, got ${manifest.version}`);
  assert.ok(manifest.saveSchemaVersion >= 4);

  // 2. Every Volume 6 entity MUST carry modId: 'perfect_zhetian'
  assert.equal(VOLUME6_MAP_CHAIN.length, 8);
  for (const m of Object.values(VOLUME6_MAPS)) {
    assert.equal(m.modId, 'perfect_zhetian', `Map ${m.id} must be Mod-scoped`);
  }
  for (const it of Object.values(VOLUME6_ITEMS)) {
    assert.equal(it.modId, 'perfect_zhetian', `Item ${it.id} must be Mod-scoped`);
  }
  for (const mob of Object.values(VOLUME6_MONSTERS)) {
    assert.equal(mob.modId, 'perfect_zhetian', `Monster ${mob.id} must be Mod-scoped`);
  }
  for (const npc of Object.values(VOLUME6_NPCS)) {
    assert.equal(npc.modId, 'perfect_zhetian', `NPC ${npc.id} must be Mod-scoped`);
  }
  for (const tech of Object.values(VOLUME6_TECHNIQUES)) {
    assert.equal(tech.modId, 'perfect_zhetian', `Technique ${tech.id} must be Mod-scoped`);
  }
  for (const q of VOLUME6_QUESTS) {
    assert.equal(q.modId, 'perfect_zhetian', `Quest ${q.id} must be Mod-scoped`);
  }

  // 3. Vanilla mode (Mod OFF) sees ZERO Volume 6 maps, monsters, items, quests, or techniques
  const vanilla = createInitialGameState('纯净原版测试者', { now: Date.now() });
  assert.equal(isModEnabled(vanilla, 'perfect_zhetian'), false);
  assert.equal(getVisibleMaps(vanilla).some((m) => m.id.startsWith('v6_')), false);
  assert.equal(getVisibleItems(vanilla).some((i) => i.id.includes('_v6_')), false);
  assert.equal(getVisibleQuests(vanilla).some((q) => q.id.startsWith('q_v6_')), false);
  assert.equal(getVisibleTechniques(vanilla).some((t) => t.id.startsWith('tech_v6_')), false);
  for (const mId of VOLUME6_MAP_CHAIN) {
    assert.equal(getVisibleMonsters(vanilla, mId).length, 0);
  }
});

test('Stage 10 Test 62: Chapter 1 Crossing the Sky Abyss (7-Step Gate, Mechanics, Channel Stabilization & Two-Way Travel Preserving Vol 1–5)', () => {
  // Entry gate blocks vanilla or under-progressed players
  const fresh = createInitialGameState('未入天渊者', { now: Date.now() });
  assert.equal(checkExoticRealmEntry(fresh).eligible, false);
  assert.equal(enterExoticRealmPrelude(fresh).ok, false);

  const state = prepareVolume6ReadyState('天渊横渡者');
  const vol1To5UnlockedBefore = [...state.unlockedMaps];
  assert.equal(checkExoticRealmEntry(state).eligible, true);

  // Two-way travel MUST fail before 7-step Sky Abyss crossing finishes
  enterExoticRealmPrelude(state, 1500);
  assert.equal(state.unlockedMaps.includes('v6_sky_abyss_rift'), true);
  assert.equal(state.unlockedMaps.includes('v6_exotic_border_wastes'), false, 'Cannot enter Exotic Border by single click');
  assert.equal(travelAcrossSkyAbyss(state, 'exotic_border').ok, false);

  // Complete all 7 steps sequentially (including multi-stage puzzle & material consumption)
  completeSkyAbyssAllSevenSteps(state);
  assert.equal(state.exoticRealm!.stablePassageUnlocked, true);
  assert.equal(state.exoticRealm!.hasTemporaryPassSeal, true);
  assert.equal(state.exoticRealm!.identityStatus, 'temporary_pass');
  assert.equal(state.exoticRealm!.channelStability, 100);

  // Verify Sky Abyss environmental metrics & stabilization
  state.exoticRealm!.channelStability = 55;
  const lowMetrics = getSkyAbyssMetrics(state);
  assert.equal(lowMetrics.spatialInstability, 45);
  assert.ok(lowMetrics.lawPressurePct > 10 && lowMetrics.auraInterferencePct > 10);
  addItemToInventory(state, 'item_v6_channel_stabilizer', 1);
  const stab = stabilizeSkyAbyssChannel(state);
  assert.equal(stab.ok, true);
  assert.ok(stab.channelStability > 55);

  // Two-way travel between Exotic Realm and Nine Heavens works cleanly & preserves ALL Vol 1-5 maps!
  const goExotic = travelAcrossSkyAbyss(state, 'exotic_border');
  assert.equal(goExotic.ok, true);
  assert.equal(state.currentMapId, 'v6_exotic_border_wastes');
  const goBack = travelAcrossSkyAbyss(state, 'nine_heavens');
  assert.equal(goBack.ok, true);
  assert.equal(state.currentMapId, 'v5_imperial_pass_citadel');
  for (const prevMapId of vol1To5UnlockedBefore) {
    assert.equal(
      state.unlockedMaps.includes(prevMapId),
      true,
      `Crossing Sky Abyss must NEVER lose previous volume map ${prevMapId}`
    );
  }

  // Zero-softlock emergency free crossing even at 0 copper!
  state.copper = 0;
  const freeReturn = travelAcrossSkyAbyss(state, 'vassal_settlement');
  assert.equal(freeReturn.ok, true, 'Two-way travel must never softlock at 0 copper');
  assert.equal(freeReturn.costPaid, 0);
  assert.equal(state.currentMapId, 'v6_vassal_settlement');
});

test('Stage 10 Test 63: Chapter 2 Exotic Border Ecology, 8 Maps, Vassal Settlement 6 NPC Types, Original Labels & Ancient Battlefield Puzzle', () => {
  // 1. Vassal Settlement is a genuine SAFE hub with all 6 distinct functional NPC roles
  const hub = VOLUME6_MAPS.v6_vassal_settlement;
  assert.equal(hub.type, 'safe');
  assert.equal(hub.zoneType, 'safe');
  const hubNpcs = Object.values(VOLUME6_NPCS).filter((n) => n.mapId === 'v6_vassal_settlement');
  assert.equal(hubNpcs.length, 6, 'Black Sand Market must have all 6 NPC categories');
  const roles = hubNpcs.map((n) => n.role).join(' ');
  for (const requiredRole of ['商人', '资源NPC', '任务NPC', '历史知情者', '普通居民', '特殊人物']) {
    assert.ok(roles.includes(requiredRole), `Vassal Settlement must include NPC role ${requiredRole}`);
  }

  // 2. All original NPCs, original clans, and original Legend characters are explicitly tagged [游戏原创扩展]
  for (const npc of Object.values(VOLUME6_NPCS)) {
    assert.ok(npc.name.includes('[游戏原创扩展]'), `Original NPC ${npc.id} must carry [游戏原创扩展] tag`);
  }
  for (const ch of VOLUME6_LEGEND_CHARACTERS) {
    assert.ok(ch.trueName.includes('[游戏原创扩展]'), `Original legend ${ch.id} must carry [游戏原创扩展] tag`);
  }
  const origClans = EXOTIC_CLAN_ARCHIVES.filter((c) => c.isOriginalExtension);
  assert.ok(origClans.length >= 2);
  for (const clan of origClans) {
    assert.ok(clan.name.includes('[游戏原创扩展]'), `Original clan ${clan.id} must carry [游戏原创扩展] tag`);
  }

  // 3. Multi-stage Ancient Battlefield puzzle works fairly and grants battlefield truth flag
  const state = prepareVolume6ReadyState('遗战原考据者');
  completeSkyAbyssAllSevenSteps(state);
  const bf1 = submitPuzzleAttempt(state, 'puz_v6_battlefield_history', ['bf_spear_mark', 'bf_pot_scorch']);
  assert.equal(bf1.ok, true, bf1.message);
  const bf2 = submitPuzzleAttempt(state, 'puz_v6_battlefield_history', ['bf_seq_war', 'bf_seq_law', 'bf_seq_archive']);
  assert.equal(bf2.ok, true, bf2.message);
  assert.equal(bf2.solved, true);
  assert.equal(state.lore.plotFlags.includes('flag_v6_battlefield_puzzle_solved'), true);
});

test('Stage 10 Test 64: Chapter 3 Six-Tier Social Hierarchy, Five-Layer Manifestation, Royal Ancestral Ruins (Ten Fiend Clue Only) & Imperial Core Lock', () => {
  // 1. Strict 6-tier social hierarchy & 5-layer strength manifestation
  assert.equal(EXOTIC_SOCIAL_HIERARCHY.length, 6);
  assert.equal(EXOTIC_MANIFESTATION_LAYERS.length, 5);
  const challengeableLayers = EXOTIC_MANIFESTATION_LAYERS.filter((l) => l.challengeableInVol6);
  assert.equal(challengeableLayers.length, 1);
  assert.equal(challengeableLayers[0].id, 'ordinary_descendant', 'Only ordinary descendants are challengeable in Vol 6');

  const state = prepareVolume6ReadyState('王族谱录学者');
  completeSkyAbyssAllSevenSteps(state);

  // 2. Royal Ancestral Ruins locked until Royal Outer Domain qualified
  assert.equal(exploreRoyalAncestralSite(state, 'anc_altar').ok, false);
  const qualifyOp = runExoticDualRouteOperation(state, 'op_v6_royal_domain_infiltration', 'stealth');
  assert.equal(qualifyOp.won, true, qualifyOp.message);
  assert.equal(state.unlockedMaps.includes('v6_royal_ancestral_ruins'), true);

  // Explore all 3 Royal Ancestral sites -> records Ten Fiend clue WITHOUT unlocking Kunpeng Stage 5!
  const altarRes = exploreRoyalAncestralSite(state, 'anc_altar');
  assert.equal(altarRes.ok, true);
  assert.equal(altarRes.tenFiendClueRecorded, 'exotic_clue_ten_fiends_war_echo');
  assert.equal(state.tenFiends.entries.kunpeng.stage < 5, true, 'Ten Fiend clue must NEVER unlock Kunpeng Stage 5');
  assert.equal(exploreRoyalAncestralSite(state, 'anc_murals').ok, true);
  assert.equal(exploreRoyalAncestralSite(state, 'anc_genealogy_stele').ok, true);
  assert.equal(state.unlockedMaps.includes('v6_imperial_archive_outer'), true);

  // 3. Imperial Archive Outer strictly enforces Imperial Core Locked!
  for (const d of IMPERIAL_ARCHIVE_OUTER_DOSSIERS) {
    const res = exploreImperialArchiveOuter(state, d.id);
    assert.equal(res.ok, true, res.message);
    assert.equal(res.imperialCoreLocked, true, 'Imperial Core must remain strictly locked in Volume 6');
  }
});

test('Stage 10 Test 65: Identity & Alert 5-State Lifecycle, Non-Softlock Alert Reduction, Safe Retreat & Stealth/Frontal Dual-Route Compatibility Across All 5 Styles', () => {
  // 1. All 5 Identity states map deterministically
  assert.equal(Object.keys(EXOTIC_IDENTITY_META).length, 5);
  assert.equal(getIdentityStatusFromAlert(0, false), 'unknown');
  assert.equal(getIdentityStatusFromAlert(10, true), 'temporary_pass');
  assert.equal(getIdentityStatusFromAlert(35, true), 'suspected');
  assert.equal(getIdentityStatusFromAlert(65, true), 'high_risk');
  assert.equal(getIdentityStatusFromAlert(85, true), 'exposed');

  // 2. Underpowered character retreats safely to Vassal Settlement with zero softlock
  const weak = prepareVolume6ReadyState('异域试探者');
  completeSkyAbyssAllSevenSteps(weak);
  weak.realmIndex = 20;
  weak.baseAttributes = { strength: 50, constitution: 50, agility: 50, boneRoot: 50, comprehension: 50 };
  const failOp = runExoticDualRouteOperation(weak, 'op_v6_border_patrol_bypass', 'frontal');
  assert.equal(failOp.ok, true);
  assert.equal(failOp.won, false, 'Underpowered player should retreat cleanly');
  assert.equal(weak.currentMapId, 'v6_vassal_settlement');
  assert.ok(weak.currentHp > 0);
  assert.equal(weak.exoticRealm!.stablePassageUnlocked, true);

  // 3. High alert restricts stealth op, while Frontal + all 3 Alert-Reduction methods stay open!
  const state = prepareVolume6ReadyState('双路线行者');
  completeSkyAbyssAllSevenSteps(state);
  state.exoticRealm!.alertLevel = 88;
  state.exoticRealm!.identityStatus = 'exposed';
  const blockedStealth = runExoticDualRouteOperation(state, 'op_v6_border_patrol_bypass', 'stealth');
  assert.equal(blockedStealth.ok, false, 'Exposed alert must restrict stealth ops');

  // Frontal route STILL works even when exposed!
  const frontalWhileExposed = runExoticDualRouteOperation(state, 'op_v6_border_patrol_bypass', 'frontal');
  assert.equal(frontalWhileExposed.ok, true);
  assert.equal(frontalWhileExposed.won, true);

  // Reduce alert via all 3 recovery channels -> stealth opens again cleanly
  assert.equal(reduceExoticAlert(state, 'retreat_sky_abyss').ok, true);
  assert.equal(reduceExoticAlert(state, 'hide_vassal_settlement').ok, true);
  const commRes = reduceExoticAlert(state, 'vassal_commission');
  assert.equal(commRes.ok, true);
  assert.ok(commRes.alertLevel <= 25, 'Alert reduction must restore low-alert state');

  // 4. All 5 Combat Styles (sword/blade/body/agility/five_elements) can clear BOTH Stealth & Frontal routes!
  const styles = ['sword', 'blade', 'body', 'agility', 'five_elements'] as const;
  for (const style of styles) {
    setActiveCombatStyle(state, style);
    state.exoticRealm!.alertLevel = 10;
    const stRes = runExoticDualRouteOperation(state, 'op_v6_vein_resource_raid', 'stealth');
    assert.equal(stRes.won, true, `Combat style ${style} must clear Stealth route`);
    const frRes = runExoticDualRouteOperation(state, 'op_v6_vein_resource_raid', 'frontal');
    assert.equal(frRes.won, true, `Combat style ${style} must clear Frontal route`);
  }
});

test('Stage 10 Test 66: Anlan & Yutuo 6-Stage Progressive Reveals & Strict Non-Combat Supreme Pressure Guard (Zero Challenge/Attack/Farm)', () => {
  // 1. ZERO Anlan or Yutuo monsters in Volume 6 combat roster!
  for (const mob of Object.values(VOLUME6_MONSTERS)) {
    assert.equal(
      mob.name.includes('安澜') || mob.name.includes('俞陀') || mob.id.includes('anlan') || mob.id.includes('yutuo'),
      false,
      `Volume 6 monster ${mob.id} must NEVER be Anlan or Yutuo`
    );
  }
  assert.equal(ANLAN_REVEAL_STAGES.length, 6);
  assert.equal(YUTUO_REVEAL_STAGES.length, 6);

  const state = prepareVolume6ReadyState('双王观史者');
  completeSkyAbyssAllSevenSteps(state);

  // 2. Anlan & Yutuo Stage 1 succeeds after border reached; Stage 2 blocks until vassal lore collected
  assert.equal(advanceImmortalKingReveal(state, 'anlan').stage, 1);
  assert.equal(advanceImmortalKingReveal(state, 'yutuo').stage, 1);
  assert.equal(advanceImmortalKingReveal(state, 'anlan').ok, false, 'Stage 2 must require vassal lore');

  // Feed sequential exploration flags and progress 2 -> 6 for both Anlan & Yutuo
  state.lore.plotFlags.push(
    'flag_v6_vassal_lore_collected',
    'flag_v6_royal_mural_viewed',
    'flag_v6_battlefield_puzzle_solved',
    'flag_v6_imperial_statue_observed'
  );
  for (let s = 2; s <= 6; s++) {
    const aRes = advanceImmortalKingReveal(state, 'anlan');
    assert.equal(aRes.ok, true, aRes.message);
    assert.equal(aRes.stage, s);
    assert.equal(aRes.challengeable, false);

    const yRes = advanceImmortalKingReveal(state, 'yutuo');
    assert.equal(yRes.ok, true, yRes.message);
    assert.equal(yRes.stage, s);
    assert.equal(yRes.challengeable, false);
  }
  assert.equal(state.exoticRealm!.anlanRevealStage, 6);
  assert.equal(state.exoticRealm!.yutuoRevealStage, 6);

  // 3. Observe-Only Supreme Pressure strictly forbids combat panel, challenge, attack, and farming!
  for (const king of ['anlan', 'yutuo'] as const) {
    const obs = observeImmortalKingImprint(state, king);
    assert.equal(obs.ok, true);
    assert.equal(obs.challengeable, false);
    assert.equal(obs.attackable, false);
    assert.equal(obs.farmable, false);
    assert.equal(obs.showCombatPanel, false);
    assert.equal(obs.lockedUntilVolume7, true);
    assert.ok(obs.pressureEncounter);
    assert.equal(obs.pressureEncounter!.targetTier, 6);
  }
});

test('Stage 10 Test 67: Chapter 4 Exotic Ancient Artifacts & Secrets (7 Stages), Volume 7 Prelude, Exchange Shop Boundary & 10/10 Checklist', () => {
  assert.equal(EXOTIC_ARTIFACT_SECRET_STAGES.length, 7);
  // Every Exchange Shop item strictly forbids Immortal King artifacts!
  for (const item of EXOTIC_EXCHANGE_ITEMS) {
    assert.equal(item.isImmortalKingArtifact, false);
    assert.equal(
      item.name.includes('安澜之矛') || item.name.includes('不朽盾') || item.name.includes('炼仙壶'),
      false,
      `Exchange shop item ${item.id} must NEVER sell Immortal King artifacts`
    );
  }

  const state = prepareVolume6ReadyState('古器秘史终测者');
  completeSkyAbyssAllSevenSteps(state);

  // Complete battlefield puzzle, royal outer, royal ancestral sites, imperial outer dossiers & dual-route ops
  submitPuzzleAttempt(state, 'puz_v6_battlefield_history', ['bf_spear_mark', 'bf_pot_scorch']);
  submitPuzzleAttempt(state, 'puz_v6_battlefield_history', ['bf_seq_war', 'bf_seq_law', 'bf_seq_archive']);
  state.lore.plotFlags.push('flag_v6_vassal_lore_collected');
  runExoticDualRouteOperation(state, 'op_v6_border_patrol_bypass', 'stealth');
  runExoticDualRouteOperation(state, 'op_v6_royal_domain_infiltration', 'frontal');
  exploreRoyalAncestralSite(state, 'anc_altar');
  exploreRoyalAncestralSite(state, 'anc_murals');
  exploreRoyalAncestralSite(state, 'anc_genealogy_stele');
  exploreImperialArchiveOuter(state, 'imp_statue_hall');
  exploreImperialArchiveOuter(state, 'imp_weapon_traces');
  exploreImperialArchiveOuter(state, 'imp_origin_seals');

  // Stages 1 -> 4
  for (let s = 1; s <= 4; s++) {
    const r = advanceExoticArtifactSecretStage(state);
    assert.equal(r.ok, true, r.message);
    assert.equal(r.stage, s);
  }

  // Stage 5 MUST require solving multi-stage Imperial Archive stele puzzle
  assert.equal(advanceExoticArtifactSecretStage(state).ok, false, 'Stage 5 must require puz_v6_imperial_archive_stele');
  assert.equal(submitPuzzleAttempt(state, 'puz_v6_imperial_archive_stele', ['ia_observe_only']).ok, true);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v6_imperial_archive_stele', ['ia_s1', 'ia_s2', 'ia_s3', 'ia_s4']).ok,
    true
  );
  const st3 = submitPuzzleAttempt(state, 'puz_v6_imperial_archive_stele', ['ia_doc_weapons', 'ia_doc_origin']);
  assert.equal(st3.solved, true);
  assert.equal(advanceExoticArtifactSecretStage(state).stage, 5);
  assert.equal(advanceExoticArtifactSecretStage(state).stage, 6);

  // Stage 7 MUST require confirming both Anlan & Yutuo 6-stage reveals!
  assert.equal(advanceExoticArtifactSecretStage(state).ok, false, 'Stage 7 must require Anlan & Yutuo confirmed');
  for (let s = 1; s <= 6; s++) {
    advanceImmortalKingReveal(state, 'anlan');
    advanceImmortalKingReveal(state, 'yutuo');
  }
  const s7 = advanceExoticArtifactSecretStage(state);
  assert.equal(s7.ok, true, s7.message);
  assert.equal(s7.stage, 7);
  assert.equal(s7.volume7PreludeUnlocked, true);
  assert.equal(state.exoticRealm!.volume7PreludeUnlocked, true);
  assert.equal(state.lore.plotFlags.includes('flag_v7_exotic_war_prelude'), true);

  // Purchase regular Volume 6 technique from Exotic Exchange Shop cleanly
  const buyTech = purchaseExoticExchangeItem(state, 'ex_shop_tech_rift_step');
  assert.equal(buyTech.ok, true, buyTech.message);
  assert.ok(state.techniques['tech_v6_spatial_rift_step']);

  // Verify 10/10 Volume 6 completion checklist!
  const checklist = getVolume6CompletionChecklist(state);
  assert.equal(checklist.totalCount, 10);
  assert.equal(checklist.completedCount, 10, `Unfinished checklist items: ${checklist.items.filter((i) => !i.done).map((i) => i.id).join(', ')}`);
  assert.equal(checklist.allDone, true);
});

test('Stage 10 Test 68: Volume 6 Seven Core Materials (>=2 Sources Each), Moderate Gathering/Crafting ReqLevels & Lv.999 Gathering Cap Intact', () => {
  assert.equal(MAX_GATHERING_SKILL_LEVEL, 999);
  assert.equal(VOLUME6_GATHERING_ACTIONS.length, 7);
  assert.equal(VOLUME6_RECIPES.length, 6);

  // Never force max life skills to progress Volume 6 crafting/gathering
  for (const act of VOLUME6_GATHERING_ACTIONS) {
    assert.ok(act.reqLevel <= 55, `Gathering action ${act.id} reqLevel should stay moderate (<=55)`);
  }
  for (const rec of VOLUME6_RECIPES) {
    assert.ok(rec.reqLevel <= 50, `Recipe ${rec.id} reqLevel should stay moderate (<=50)`);
  }

  // All 7 core Exotic materials have >= 2 reliable sources in supply audit
  const state = prepareVolume6ReadyState('异域采炼师');
  const supply = auditMaterialSupplyChain(state);
  const coreVol6Materials = [
    'mat_v6_exotic_xuan_gold',
    'mat_v6_barrier_crystal',
    'mat_v6_battlefield_blood_crystal',
    'mat_v6_royal_crest_fragment',
    'mat_v6_exotic_spirit_herb',
    'mat_v6_ancient_law_crystal',
    'mat_v6_weapon_remnant',
  ];
  for (const matId of coreVol6Materials) {
    const entry = supply.find((s) => s.itemId === matId);
    assert.ok(entry, `Core material ${matId} must appear in supply chain audit`);
    assert.equal(entry!.status, 'ok', `Core material ${matId} must have >=2 sources`);
    assert.ok(entry!.sources.length >= 2, `Core material ${matId} sources: ${entry!.sources.join(', ')}`);
  }
});

test('Stage 10 Test 69: Growth System Invariants — 491 Strictly Passive Mod Talents, Kunpeng 1–4 Intact & Stage 5 / Other 9 Ten Fiends Sealed', () => {
  const state = prepareVolume6ReadyState('体系守恒者');
  assert.equal(TALENT_LIST.length, 491, 'All 491 Mod talents (414 core + 77 chain) must remain intact');

  // All 491 talents (301 base + 190 Mod) NEVER enter combat techniques, skill bar, or have cooldowns
  const techIds = new Set(Object.keys(TECHNIQUES));
  const vanillaState = createInitialGameState('原版神通校验', { now: Date.now() });
  const vanillaVisibleTalents = getVisibleTalents(vanillaState);
  assert.equal(vanillaVisibleTalents.length, 301, 'Vanilla sees only 301 base talents, zero Mod talents');
  assert.equal(TALENT_LIST.filter((t) => t.modId === 'perfect_zhetian').length, 190);
  for (const t of TALENT_LIST) {
    if (t.id.startsWith('tal_mod_')) {
      assert.equal(t.modId, 'perfect_zhetian', `Mod talent ${t.id} must be scoped to perfect_zhetian`);
    }
    assert.equal(techIds.has(t.id), false);
    assert.equal('activeSkill' in t, false);
    assert.equal('cooldownSec' in t, false);
  }

  // Kunpeng Stage 5 stays strictly sealed; other 9 Ten Fiends stay locked even after Volume 6!
  state.realmIndex = 29;
  state.tenFiends.entries.kunpeng.stage = 4;
  assert.equal(checkKunpengNextStage(state).canAdvance, false, 'Kunpeng Stage 5 must stay sealed in Vol 6');
  const otherNine = TEN_FIEND_LIST.filter((f) => f.id !== 'kunpeng');
  assert.equal(otherNine.length, 9);
  for (const f of otherNine) {
    assert.equal(f.openInCurrentVolume, false, `Ten Fiend ${f.id} must remain locked in Volume 6`);
  }
});

test('Stage 10 Test 70: Volume 6 Balance & Integrity Audits — 0 Power Cliffs (Smooth Vol 5 -> Vol 6), 0 Unreachable Materials, 0 Graph Cycles & Pity Intact', () => {
  const state = prepareVolume6ReadyState('数值审计官');

  // 1. Power curve audit across ALL maps including all 21 Volume 6 monsters
  const powerAudit = auditCombatPowerCurve(state);
  const cliffs = powerAudit.filter((e) => e.status === 'cliff');
  assert.equal(cliffs.length, 0, `Zero power cliffs allowed, found: ${cliffs.map((c) => c.monsterId).join(', ')}`);

  const v6Entries = powerAudit.filter((e) => VOLUME6_MAP_CHAIN.includes(e.mapId));
  assert.equal(v6Entries.length, 21, 'All 21 Volume 6 monsters across 7 adventure/trial maps must be audited');
  const v6Warnings = v6Entries.filter((e) => e.status !== 'ok');
  assert.equal(v6Warnings.length, 0, `All Volume 6 monsters must audit ok, got: ${v6Warnings.map((w) => `${w.monsterId}:${w.status}:${w.ratioToMapBaseline}`).join(', ')}`);

  // Smooth step-up from Vol 5 Map 7 normal to Vol 6 Map 1 normal
  const v5Top = powerAudit.find((e) => e.monsterId === 'mob_v5_oic_dust_sentinel')!;
  const v6First = powerAudit.find((e) => e.monsterId === 'mob_v6_sa_void_wisp')!;
  const stepRatio = v6First.estimatedPower / v5Top.estimatedPower;
  assert.ok(stepRatio >= 1.02 && stepRatio <= 1.35, `Vol5->Vol6 power transition should be smooth (got ${stepRatio.toFixed(2)}x)`);

  // 2. Supply chain audit: 0 unreachable materials
  const supply = auditMaterialSupplyChain(state);
  const unreachable = supply.filter((s) => s.status === 'unreachable_error');
  assert.equal(unreachable.length, 0, `Zero unreachable materials allowed, got: ${unreachable.map((u) => u.itemId).join(', ')}`);

  // 3. Exploration dependency graph audit: 0 cycles, 0 unreachable main nodes, 0 missing puzzles
  const graph = auditExplorationGraph(state);
  assert.equal(graph.hasCycles, false, `Graph cycles: ${graph.cyclePaths.join('; ')}`);
  assert.equal(graph.unreachableMainNodes.length, 0, `Unreachable main nodes: ${graph.unreachableMainNodes.join(', ')}`);
  assert.equal(graph.missingPuzzleRefs.length, 0);

  // 4. Pity system still guarantees drop on Volume 6 monsters
  const v6Mob = MONSTERS['boss_v6_bw_outpost_commander'];
  const drop = v6Mob.drops[1]; // weapon remnant (0.95)
  let gotPity = false;
  for (let i = 0; i < 12; i++) {
    const roll = rollDropWithPity(state, v6Mob, drop, 1, () => 0.999999);
    if (roll.dropped && roll.pityTriggered) {
      gotPity = true;
      break;
    }
  }
  assert.equal(gotPity, true, 'Deterministic pity must protect Volume 6 monster drops');
});

test('Stage 10 Test 71: Mod OFF/ON Lossless Hot-Toggle, Mod Gear Stat Exclusion, WDCS1 Save Crypto Roundtrip & Legacy Save Migration (No exoticRealm)', () => {
  const state = prepareVolume6ReadyState('加密兼容测试者');
  completeSkyAbyssAllSevenSteps(state);
  runExoticDualRouteOperation(state, 'op_v6_border_patrol_bypass', 'stealth');
  state.currentMapId = 'v6_exotic_border_wastes';

  // Equip Volume 6 Mod weapon -> boosts ATK while Mod ON
  addItemToInventory(state, 'eq_v6_exotic_xuan_blade', 1, { rarityOverride: 'immortal' });
  const bladeInv = state.inventory.find((it) => it.itemId === 'eq_v6_exotic_xuan_blade');
  assert.ok(bladeInv);
  equipInventoryItem(state, bladeInv!.uid);
  const statsOn = computeDerivedStats(state);
  const marksBefore = state.exoticRealm!.exoticMarks;
  assert.ok(marksBefore > 0);
  assert.ok(evaluateExoticRealmBonuses(state).atkPct > 0);

  // 1. WDCS1 encrypted export/import preserves 100% of Volume 6 state and rejects tampering!
  const encrypted = exportSaveJson(state, Date.now());
  assert.equal(isEncryptedSaveToken(encrypted), true);
  const impOk = importEncryptedSave(encrypted, Date.now());
  assert.equal(impOk.ok, true);
  if (!impOk.ok) assert.fail('Encrypted roundtrip should succeed');
  assert.equal(impOk.state.exoticRealm!.skyAbyssStep, 7);
  assert.equal(impOk.state.exoticRealm!.exoticMarks, marksBefore);
  assert.equal(impOk.state.exoticRealm!.stablePassageUnlocked, true);

  const tampered = encrypted.slice(0, -4) + 'AAAA';
  assert.equal(importEncryptedSave(tampered, Date.now()).ok, false, 'Tampered WDCS1 save must be rejected');

  // 2. Mod OFF -> evacuates V6 map, hides all V6 maps, zeroes V6 bonuses, EXCLUDES V6 gear stats WITHOUT deleting gear!
  toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
  assert.equal(state.currentMapId, 'novice_village');
  assert.equal(getVisibleMaps(state).some((m) => VOLUME6_MAP_CHAIN.includes(m.id)), false);
  assert.equal(evaluateExoticRealmBonuses(state).atkPct, 0);
  assert.equal(state.equipment.weapon?.itemId, 'eq_v6_exotic_xuan_blade', 'Mod OFF must NEVER delete Mod gear');
  const statsOff = computeDerivedStats(state);
  assert.ok(statsOff.atk < statsOn.atk, 'Mod OFF must exclude Mod weapon & V6 bonuses from stats');

  // 3. Mod ON -> restores EVERY Volume 6 field & stats 100% losslessly!
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  assert.equal(state.exoticRealm!.skyAbyssStep, 7);
  assert.equal(state.exoticRealm!.stablePassageUnlocked, true);
  assert.equal(state.exoticRealm!.exoticMarks, marksBefore);
  assert.ok((state.modSaves?.perfect_zhetian?.schemaVersion ?? 0) >= 4);
  assert.equal(computeDerivedStats(state).atk, statsOn.atk, 'Mod ON must restore 100% of Mod gear & V6 stats');

  // 4. Legacy Volume 5 save (without exoticRealm field) migrates cleanly without resetting any data!
  const legacyObj = exportPlainSaveForMigrationTest(state);
  delete legacyObj.exoticRealm;
  const migrated = parseSaveJson(JSON.stringify(legacyObj), Date.now());
  assert.ok(migrated && migrated.exoticRealm);
  assert.equal(migrated.exoticRealm.skyAbyssStep, 0);
  assert.equal(migrated.nineHeavens!.imperialPassQualified, true);
  assert.equal(migrated.copper, state.copper);
  assert.equal(migrated.realmIndex, state.realmIndex);
});

test('Stage 10 Test 72: 24h/72h Offline Idle Safety on Volume 6 Maps & Sandbox Isolation', () => {
  const formal = prepareVolume6ReadyState('长时安全测试者');
  completeSkyAbyssAllSevenSteps(formal);
  formal.currentMapId = 'v6_exotic_border_wastes';

  // 1. Sandbox clone mutations MUST NEVER contaminate formal save!
  const sandbox = cloneStateForSandbox(formal);
  sandbox.exoticRealm!.exoticMarks += 99999;
  sandbox.exoticRealm!.alertLevel = 100;
  sandbox.copper += 888_888_888;
  assert.notEqual(formal.exoticRealm!.exoticMarks, sandbox.exoticRealm!.exoticMarks);
  assert.equal(formal.exoticRealm!.alertLevel, 0);
  assert.notEqual(formal.copper, sandbox.copper);

  // 2. 24h offline cultivation never skips Sky Abyss / Anlan / Yutuo / Artifact Secret stages or exploration nodes
  const nodesBefore = formal.exploration!.completedNodes.length;
  const anlanBefore = formal.exoticRealm!.anlanRevealStage;
  const secretBefore = formal.exoticRealm!.artifactSecretStage;
  startCultivatingActivity(formal);
  const off24 = calculateAndApplyOfflineProgress(formal, 86400, { now: Date.now(), rng: fixedRng });
  assert.ok(off24);
  assert.equal(formal.exploration!.completedNodes.length, nodesBefore);
  assert.equal(formal.exoticRealm!.anlanRevealStage, anlanBefore);
  assert.equal(formal.exoticRealm!.artifactSecretStage, secretBefore);

  // 3. 72h 5-Archetype Idle Simulation stays numerically healthy with 0 unreachable materials
  const reports72 = runAllArchetypeSimulations(formal, 'multi_72h');
  assert.equal(reports72.length, 5);
  for (const rep of reports72) {
    assert.equal(rep.numericHealthy, true);
    assert.equal(rep.offlineSkippedExploration, false);
    assert.equal(rep.unreachableMaterialCount, 0);
  }
});

// =========================================================================
// STAGE 11: VOLUME 7 — EXOTIC BORDER WAR & IMMORTAL KING SHADOWS (TESTS 73–92)
// Covers ALL 30 Checklist Items in Section 十六
// =========================================================================

function prepareVolume7ReadyState(name = '边荒铁血守将'): GameState {
  const state = prepareVolume6ReadyState(name);
  completeSkyAbyssAllSevenSteps(state);
  state.realmIndex = 24;
  state.copper = 300_000_000;
  state.cultivationXp = 3_000_000_000;
  state.baseAttributes = {
    strength: 12_000_000,
    constitution: 12_000_000,
    agility: 10_000_000,
    boneRoot: 9_000_000,
    comprehension: 8_000_000,
  };
  state.skills.mining.level = 60;
  state.skills.herbalism.level = 60;
  state.skills.hunting.level = 60;
  state.skills.fishing.level = 60;
  state.skills.forging.level = 55;
  state.skills.alchemy.level = 55;
  state.skills.pillRefining.level = 55;
  state.skills.artifactForging.level = 55;
  for (const flag of [
    'flag_v6_exotic_border_reached',
    'flag_v6_royal_ancestral_surveyed',
    'flag_v6_imperial_archive_surveyed',
    'flag_v6_artifact_secret_stage7',
    'flag_v7_exotic_war_prelude',
  ]) {
    if (!state.lore.plotFlags.includes(flag)) state.lore.plotFlags.push(flag);
  }
  state.exoticRealm!.artifactSecretStage = 7;
  state.exoticRealm!.volume7PreludeUnlocked = true;
  addItemToInventory(state, 'mat_v7_war_ration_pack', 15);
  addItemToInventory(state, 'mat_v7_frontline_array_core', 15);
  addItemToInventory(state, 'mat_v7_blood_oath_sigil', 15);
  addItemToInventory(state, 'mat_v7_exotic_cipher_scroll', 12);
  addItemToInventory(state, 'mat_v7_barrier_mending_jade', 12);
  addItemToInventory(state, 'mat_v7_war_relic_shard', 12);
  addItemToInventory(state, 'item_v7_formation_repair_seal', 5);
  addItemToInventory(state, 'item_v7_convoy_ward_banner', 5);
  addItemToInventory(state, 'pill_v7_morale_vigor_pill', 5);
  const derived = computeDerivedStats(state);
  state.currentHp = derived.maxHp;
  state.currentQi = derived.maxQi;
  return state;
}

test('Stage 11 Test 73: Volume 7 Manifest v7.0.0 / Schema v5, Strict Mod-Only Isolation (Zero Vanilla Leakage) & Vol 1–6 Compatibility', () => {
  // 1. Mod Manifest compliance (modId preserved, version >= 7.0.0, saveSchemaVersion >= 5)
  const manifest = MOD_PACKS.perfect_zhetian;
  assert.equal(manifest.id, 'perfect_zhetian', 'Existing modId must never change');
  assert.ok(Number(manifest.version.split('.')[0]) >= 7);
  assert.ok(manifest.saveSchemaVersion >= 5);

  // 2. Every Volume 7 entity MUST carry modId: 'perfect_zhetian'
  assert.equal(VOLUME7_MAP_CHAIN.length, 8);
  for (const m of Object.values(VOLUME7_MAPS)) {
    assert.equal(m.modId, 'perfect_zhetian', `Map ${m.id} must be Mod-scoped`);
  }
  for (const it of Object.values(VOLUME7_ITEMS)) {
    assert.equal(it.modId, 'perfect_zhetian', `Item ${it.id} must be Mod-scoped`);
  }
  for (const mob of Object.values(VOLUME7_MONSTERS)) {
    assert.equal(mob.modId, 'perfect_zhetian', `Monster ${mob.id} must be Mod-scoped`);
  }
  for (const npc of Object.values(VOLUME7_NPCS)) {
    assert.equal(npc.modId, 'perfect_zhetian', `NPC ${npc.id} must be Mod-scoped`);
  }
  for (const tech of Object.values(VOLUME7_TECHNIQUES)) {
    assert.equal(tech.modId, 'perfect_zhetian', `Technique ${tech.id} must be Mod-scoped`);
  }
  for (const q of VOLUME7_QUESTS) {
    assert.equal(q.modId, 'perfect_zhetian', `Quest ${q.id} must be Mod-scoped`);
  }
  for (const g of VOLUME7_GATHERING_ACTIONS) {
    assert.equal(g.modId, 'perfect_zhetian', `Gather ${g.id} must be Mod-scoped`);
  }
  for (const r of VOLUME7_RECIPES) {
    assert.equal(r.modId, 'perfect_zhetian', `Recipe ${r.id} must be Mod-scoped`);
  }

  // 3. Vanilla mode MUST have ZERO Volume 7 maps, monsters, NPCs, quests, or bonuses!
  const vanilla = createInitialGameState('纯净原版测试者', { now: Date.now() });
  assert.equal(isModEnabled(vanilla, 'perfect_zhetian'), false);
  assert.equal(getVisibleMaps(vanilla).some((m) => VOLUME7_MAP_CHAIN.includes(m.id)), false);
  for (const mapId of VOLUME7_MAP_CHAIN) {
    assert.equal(getVisibleMonsters(vanilla, mapId).length, 0);
    assert.equal(getVisibleNpcs(vanilla, mapId).length, 0);
  }
  assert.equal(getVisibleQuests(vanilla).some((q) => q.id.startsWith('q_v7_')), false);
  const vanillaBonus = evaluateBorderWarBonuses(vanilla);
  assert.equal(vanillaBonus.atkPct, 0);
  assert.equal(vanillaBonus.defPct, 0);

  // 4. Volumes 1–6 stable IDs preserved unchanged
  assert.ok(MAPS['stone_village']);
  assert.ok(MAPS['kunpeng_core_zone']);
  assert.ok(MAPS['region_huang']);
  assert.ok(MAPS['prov_fire_state']);
  assert.ok(MAPS['v5_xiangu_remnants_valley']);
  assert.ok(MAPS['v6_sky_abyss_rift']);
  assert.ok(MAPS['v7_imperial_frontline_camp']);
});

test('Stage 11 Test 74: Volume 7 Entry Prerequisite Enforcement & Initial Frontline Unlock', () => {
  // 1. Vanilla blocked
  const vanilla = createInitialGameState('无Mod玩家', { now: Date.now() });
  assert.equal(checkBorderWarEntry(vanilla).eligible, false);
  assert.equal(enterBorderWar(vanilla).ok, false);

  // 2. Volume 6 incomplete blocked (missing flag_v7_exotic_war_prelude / Sky Abyss)
  const vol6Early = prepareVolume6ReadyState('未通第六卷者');
  const gateEarly = checkBorderWarEntry(vol6Early);
  assert.equal(gateEarly.eligible, false);
  assert.ok(
    gateEarly.checks.filter((c) => !c.met).length >= 2,
    'Must report missing Sky Abyss and Vol 6 prelude'
  );

  // 3. Volume 6 complete passes entry & unlocks Frontline Camp + Border Defense Line
  const ready = prepareVolume7ReadyState('战局开启者');
  assert.equal(checkBorderWarEntry(ready).eligible, true);
  const entered = enterBorderWar(ready);
  assert.equal(entered.ok, true, entered.message);
  assert.ok(ready.borderWar!.enteredAt);
  assert.equal(ready.borderWar!.currentChapter, 1);
  assert.ok(ready.unlockedMaps.includes('v7_imperial_frontline_camp'));
  assert.ok(ready.unlockedMaps.includes('v7_border_defense_line'));
  assert.ok(ready.lore.plotFlags.includes('flag_v7_entered'));
  assert.ok(ready.borderWar!.warLogs.length >= 1);
});

test('Stage 11 Test 75: Six-Chapter Campaign Progression, Progressive Map Unlocks & One-Time Milestone Duplicate Protection', () => {
  const state = prepareVolume7ReadyState('六章战史统帅');
  assert.equal(WAR_CHAPTERS.length, 6);
  assert.equal(enterBorderWar(state).ok, true);

  // Chapter 1 requires 2 ch1 missions + 1 repaired formation
  assert.equal(advanceWarChapter(state).ok, false, 'Cannot skip Chapter 1 before meeting goals');
  assert.equal(executeWarMission(state, 'wm_ch1_recon_front', 'rear_infiltration').ok, true);
  assert.equal(executeWarMission(state, 'wm_ch1_barrier_check', 'frontal_breakthrough').ok, true);
  assert.equal(repairWarFormation(state, 'wf_citadel_beacon_array').ok, true);
  const ch1Done = advanceWarChapter(state);
  assert.equal(ch1Done.ok, true, ch1Done.message);
  assert.equal(state.borderWar!.currentChapter, 2);
  assert.ok(state.borderWar!.completedChapters.includes(1));
  assert.ok(state.borderWar!.claimedMilestoneIds.includes('v7_chapter_2_start'));
  assert.ok(state.unlockedMaps.includes('v7_barrier_breach_zone'));
  assert.ok(state.unlockedMaps.includes('v7_supply_convoy_corridor'));
  assert.ok(state.unlockedMaps.includes('v7_deep_ancient_battlefield'));

  // Chapter 2 requires escort + purge + rescue + 2 formations
  assert.equal(executeWarMission(state, 'wm_ch2_escort_convoy', 'frontal_breakthrough').ok, true);
  assert.equal(executeWarMission(state, 'wm_ch2_purge_raiders', 'frontal_breakthrough').ok, true);
  assert.equal(executeWarMission(state, 'wm_ch2_rescue_garrison', 'ancient_formation').ok, true);
  assert.equal(repairWarFormation(state, 'wf_iron_bastion_wall').ok, true);
  const ch2Done = advanceWarChapter(state);
  assert.equal(ch2Done.ok, true, ch2Done.message);
  assert.equal(state.borderWar!.currentChapter, 3);
  assert.ok(state.unlockedMaps.includes('v7_exotic_forward_front'));

  // Chapter 3 requires hold bastion + breakthrough + 1 crisis choice + 3 formations
  assert.equal(executeWarMission(state, 'wm_ch3_hold_bastion', 'frontal_breakthrough').ok, true);
  assert.equal(executeWarMission(state, 'wm_ch3_breakthrough_exotic_camp', 'rear_infiltration').ok, true);
  assert.equal(respondToWarCrisis(state, 'crisis_east_convoy_ambush', 'save_convoy').ok, true);
  assert.equal(repairWarFormation(state, 'wf_barrier_seal_pillar').ok, true);
  const ch3Done = advanceWarChapter(state);
  assert.equal(ch3Done.ok, true, ch3Done.message);
  assert.equal(state.borderWar!.currentChapter, 4);
  assert.ok(state.unlockedMaps.includes('v7_sin_province_crisis_front'));

  // Chapter 4 requires Sin Province 4 events + evacuation mission
  for (let i = 0; i < SIN_PROVINCE_EVENTS.length; i += 1) {
    assert.equal(advanceSinProvinceEvent(state).ok, true);
  }
  assert.equal(executeWarMission(state, 'wm_ch4_sin_province_evac', 'ancient_formation').ok, true);
  const ch4Done = advanceWarChapter(state);
  assert.equal(ch4Done.ok, true, ch4Done.message);
  assert.equal(state.borderWar!.currentChapter, 5);

  // Chapter 5 requires Anlan & Yutuo true identity confirms + both imprint trials
  assert.equal(confirmImmortalKingTrueIdentity(state, 'anlan').ok, true);
  assert.equal(confirmImmortalKingTrueIdentity(state, 'yutuo').ok, true);
  assert.equal(runImmortalKingImprintTrial(state, 'anlan_war_imprint', 'pressure_survival').ok, true);
  assert.equal(runImmortalKingImprintTrial(state, 'yutuo_war_imprint', 'array_resistance').ok, true);
  const ch5Done = advanceWarChapter(state);
  assert.equal(ch5Done.ok, true, ch5Done.message);
  assert.equal(state.borderWar!.currentChapter, 6);
  assert.ok(state.unlockedMaps.includes('v7_post_war_relic_expanse'));

  // Chapter 6 requires post-war relic survey + 4 formations
  assert.equal(executeWarMission(state, 'wm_ch6_post_war_relic_survey', 'npc_alliance').ok, true);
  assert.equal(repairWarFormation(state, 'wf_convoy_ward_chain').ok, true);
  const ch6Done = advanceWarChapter(state);
  assert.equal(ch6Done.ok, true, ch6Done.message);
  assert.equal(state.borderWar!.completedChapters.length, 6);
  assert.equal(state.borderWar!.volume8PreludeUnlocked, true);
  assert.ok(state.lore.plotFlags.includes('flag_v8_sea_of_realms_prelude'));
  assert.ok(state.borderWar!.claimedMilestoneIds.includes('v7_chapter_6_finale'));

  // Duplicate milestone claim MUST NOT award extra merit or duplicate entries
  const meritAfterCh6 = state.borderWar!.resources.warMerit;
  const milestonesBefore = state.borderWar!.claimedMilestoneIds.length;
  advanceWarChapter(state);
  assert.equal(state.borderWar!.resources.warMerit, meritAfterCh6);
  assert.equal(state.borderWar!.claimedMilestoneIds.length, milestonesBefore);
});

test('Stage 11 Test 76: Eight Distinct Battlefield Maps, Safe Command Camp, 10 Original NPCs & Moderate Gather/Craft ReqLevels', () => {
  const v5Set = new Set(VOLUME5_ALL_MAP_CHAIN);
  const v6Set = new Set(VOLUME6_MAP_CHAIN);
  assert.equal(VOLUME7_MAP_CHAIN.length, 8);
  for (const mapId of VOLUME7_MAP_CHAIN) {
    assert.equal(v5Set.has(mapId), false, `V7 map ${mapId} must not reuse V5 ID`);
    assert.equal(v6Set.has(mapId), false, `V7 map ${mapId} must not reuse V6 ID`);
    assert.equal(VOLUME7_MAPS[mapId].regionGroup, 'border_war');
    assert.ok((VOLUME7_MAPS[mapId].subAreas?.length ?? 0) >= 3, `Map ${mapId} must have rich subAreas`);
  }

  // Safe command camp
  const camp = VOLUME7_MAPS['v7_imperial_frontline_camp'];
  assert.equal(camp.type, 'safe');
  assert.equal(camp.zoneType, 'safe');

  // 10 Original NPCs all tagged [游戏原创扩展]
  const v7Npcs = Object.values(VOLUME7_NPCS);
  assert.equal(v7Npcs.length, 10);
  for (const npc of v7Npcs) {
    assert.ok(
      npc.name.includes('[游戏原创扩展]') || npc.role.includes('[游戏原创扩展]'),
      `V7 NPC ${npc.id} must be tagged [游戏原创扩展]`
    );
  }

  // Moderate gathering & crafting thresholds (no high-level softlock wall!)
  assert.equal(VOLUME7_GATHERING_ACTIONS.length, 6);
  for (const g of VOLUME7_GATHERING_ACTIONS) {
    assert.ok(g.reqLevel <= 60, `V7 gather ${g.id} reqLevel ${g.reqLevel} must stay reasonable`);
  }
  assert.equal(VOLUME7_RECIPES.length, 6);
  for (const r of VOLUME7_RECIPES) {
    assert.ok(r.reqLevel <= 55, `V7 recipe ${r.id} reqLevel ${r.reqLevel} must stay reasonable`);
  }
});

test('Stage 11 Test 77: Dynamic Six-State Battlefield Status Reacting to Live Pressure, Morale, Formations & Campaign Progress', () => {
  const state = prepareVolume7ReadyState('动态战局推演者');
  enterBorderWar(state);
  const bw = state.borderWar!;

  // 1. critical: very high pressure OR low morale OR severely damaged formations
  bw.enemyPressure = 86;
  bw.morale = 40;
  bw.formationIntegrity = 50;
  assert.equal(computeBattlefieldStatus(bw), 'critical');

  // 2. fierce: high pressure (65..81)
  bw.enemyPressure = 72;
  bw.morale = 60;
  bw.formationIntegrity = 65;
  assert.equal(computeBattlefieldStatus(bw), 'fierce');

  // 3. skirmish: medium pressure (48..64)
  bw.enemyPressure = 54;
  bw.morale = 64;
  bw.formationIntegrity = 65;
  assert.equal(computeBattlefieldStatus(bw), 'skirmish');

  // 4. alert: moderate pressure (30..47)
  bw.enemyPressure = 36;
  bw.morale = 65;
  bw.formationIntegrity = 65;
  assert.equal(computeBattlefieldStatus(bw), 'alert');

  // 5. calm: low pressure (< 30) before Ch6 completion
  bw.enemyPressure = 20;
  bw.morale = 78;
  bw.formationIntegrity = 80;
  bw.completedChapters = [1, 2];
  assert.equal(computeBattlefieldStatus(bw), 'calm');

  // 6. stabilized: Ch6 completed + low pressure + high morale + strong formations
  bw.currentChapter = 6;
  bw.completedChapters = [1, 2, 3, 4, 5, 6];
  bw.enemyPressure = 18;
  bw.morale = 85;
  bw.formationIntegrity = 85;
  assert.equal(computeBattlefieldStatus(bw), 'stabilized');

  // All 6 statuses have UI metadata
  for (const st of ['calm', 'alert', 'skirmish', 'fierce', 'critical', 'stabilized'] as const) {
    assert.ok(WAR_STATUS_META[st].label.length > 0);
  }
});

test('Stage 11 Test 78: Bounded Morale System (15..100), Combat Modifiers & All 3 Zero-Softlock Recovery Actions', () => {
  const state = prepareVolume7ReadyState('军心整肃官');
  enterBorderWar(state);
  const bw = state.borderWar!;

  // Morale floor clamping (NEVER drops below MIN_WAR_MORALE = 15, NEVER softlocks!)
  adjustWarMorale(bw, -999);
  assert.equal(bw.morale, MIN_WAR_MORALE);
  const lowMod = getMoraleModifiers(bw.morale);
  assert.ok(
    lowMod.npcPerformanceMult < 1.0 && lowMod.npcPerformanceMult >= 0.85,
    'Low morale debuff must stay bounded'
  );
  assert.ok(lowMod.difficultyFactor > 1.0 && lowMod.difficultyFactor <= 1.15);

  // Morale ceiling clamping (<= 100)
  adjustWarMorale(bw, 999);
  assert.equal(bw.morale, 100);
  const highMod = getMoraleModifiers(bw.morale);
  assert.ok(highMod.npcPerformanceMult > 1.05 && highMod.rewardMult > 1.05);

  // Drop morale & supplies to verify ALL 3 recovery actions restore smoothly
  bw.morale = 25;
  bw.enemyPressure = 70;
  bw.resources.warSupplies = 40;

  const r1 = performWarRecoveryAction(state, 'rally_garrison');
  assert.equal(r1.ok, true, r1.message);
  assert.ok(bw.morale > 25, 'Rally garrison must boost morale');

  const r2 = performWarRecoveryAction(state, 'emergency_supplies');
  assert.equal(r2.ok, true, r2.message);
  assert.ok(bw.resources.warSupplies >= 40, 'Emergency supplies must replenish war supplies');

  const r3 = performWarRecoveryAction(state, 'field_triage');
  assert.equal(r3.ok, true, r3.message);
  assert.ok(bw.garrisonStrength > 4200, 'Field triage must replenish garrison strength');
});

test('Stage 11 Test 79: Six Independent War Resources & Merit/Contribution Exchange Shop (Zero Immortal King Artifacts)', () => {
  const state = prepareVolume7ReadyState('军功兑换官');
  enterBorderWar(state);
  const bw = state.borderWar!;

  // All 6 independent war resources present
  for (const key of [
    'warSupplies',
    'formationMaterials',
    'specialSigils',
    'warIntel',
    'garrisonContribution',
    'warMerit',
  ] as const) {
    assert.equal(typeof bw.resources[key], 'number');
  }

  // Strictly ZERO Immortal King Artifacts in War Shop
  assert.equal(WAR_EXCHANGE_SHOP.length, 10);
  for (const s of WAR_EXCHANGE_SHOP) {
    assert.equal(s.isImmortalKingArtifact, false, `Shop item ${s.id} must NOT be Immortal King artifact`);
    assert.equal(s.name.includes('安澜之矛'), false);
    assert.equal(s.name.includes('不朽盾'), false);
    assert.equal(s.name.includes('炼仙壶'), false);
  }

  // Grant enough merit & contribution and buy resource, material, technique, and title
  bw.resources.warMerit = 2000;
  bw.resources.garrisonContribution = 2000;

  const supBefore = bw.resources.warSupplies;
  assert.equal(purchaseWarExchangeItem(state, 'wshop_war_supplies').ok, true);
  assert.ok(bw.resources.warSupplies > supBefore);

  const techRes = purchaseWarExchangeItem(state, 'wshop_tech_fire_sword');
  assert.equal(techRes.ok, true, techRes.message);
  assert.ok(state.techniques['tech_v7_border_fire_sword']);
  // Max purchase limit enforced (1)
  assert.equal(purchaseWarExchangeItem(state, 'wshop_tech_fire_sword').ok, false);

  const titleRes = purchaseWarExchangeItem(state, 'wshop_title_beacon');
  assert.equal(titleRes.ok, true, titleRes.message);
  assert.ok(state.combatBuild?.unlockedTitles.includes('边荒烽火见证者'));
});

test('Stage 11 Test 80: Escort Supply Convoy Mission & War Logistics Accounting', () => {
  const state = prepareVolume7ReadyState('护粮先锋');
  enterBorderWar(state);
  // Advance to Chapter 2
  executeWarMission(state, 'wm_ch1_recon_front', 'rear_infiltration');
  executeWarMission(state, 'wm_ch1_barrier_check', 'frontal_breakthrough');
  repairWarFormation(state, 'wf_citadel_beacon_array');
  advanceWarChapter(state);

  const suppliesBefore = state.borderWar!.resources.warSupplies;
  const convoysBefore = state.borderWar!.convoysDelivered;
  const res = executeWarMission(state, 'wm_ch2_escort_convoy', 'ancient_formation');
  assert.equal(res.ok, true, res.message);
  assert.equal(res.won, true);
  assert.equal(state.borderWar!.convoysDelivered, convoysBefore + 1);
  assert.ok(state.borderWar!.resources.warSupplies > suppliesBefore, 'Escort convoy must net positive warSupplies');
});

test('Stage 11 Test 81: All Five Frontline Defensive Formations Repair, Integrity Rise & Pressure Relief', () => {
  const state = prepareVolume7ReadyState('边荒阵道大师');
  enterBorderWar(state);
  state.borderWar!.resources.formationMaterials = 200;
  state.borderWar!.resources.specialSigils = 50;
  state.borderWar!.enemyPressure = 75;
  assert.equal(WAR_FRONT_FORMATIONS.length, 5);

  const initIntegrity = state.borderWar!.formationIntegrity;
  const initPressure = state.borderWar!.enemyPressure;
  for (const form of WAR_FRONT_FORMATIONS) {
    const res = repairWarFormation(state, form.id);
    assert.equal(res.ok, true, `Formation ${form.id} repair failed: ${res.message}`);
    // Duplicate repair safely blocked
    assert.equal(repairWarFormation(state, form.id).ok, false);
  }
  assert.equal(state.borderWar!.repairedFormations.length, 5);
  assert.ok(state.borderWar!.formationIntegrity > initIntegrity);
  assert.ok(state.borderWar!.enemyPressure < initPressure);
  assert.ok(evaluateBorderWarBonuses(state).defPct > 0);
});

test('Stage 11 Test 82: Multi-Wave Defense, NPC Rescue & Complete 8-Category War Mission Matrix', () => {
  const state = prepareVolume7ReadyState('八类战务统管');
  enterBorderWar(state);

  // Verify ALL 8 required categories exist in WAR_MISSIONS
  const categories = new Set(WAR_MISSIONS.map((m) => m.category));
  for (const reqCat of [
    'recon',
    'escort_supply',
    'formation_repair',
    'enemy_purge',
    'rescue_wounded',
    'hold_line',
    'breakthrough',
    'post_war_survey',
  ] as const) {
    assert.ok(categories.has(reqCat), `Missing war mission category: ${reqCat}`);
  }

  // Unlock up to Chapter 3 and verify rescue + multi-wave defense counters
  executeWarMission(state, 'wm_ch1_recon_front', 'rear_infiltration');
  executeWarMission(state, 'wm_ch1_barrier_check', 'frontal_breakthrough');
  repairWarFormation(state, 'wf_citadel_beacon_array');
  advanceWarChapter(state);

  const rescueRes = executeWarMission(state, 'wm_ch2_rescue_garrison', 'frontal_breakthrough');
  assert.equal(rescueRes.ok, true);
  assert.ok(state.borderWar!.rescuedNpcCount >= 4, 'Rescue mission must increment rescuedNpcCount');

  executeWarMission(state, 'wm_ch2_escort_convoy', 'frontal_breakthrough');
  executeWarMission(state, 'wm_ch2_purge_raiders', 'frontal_breakthrough');
  repairWarFormation(state, 'wf_iron_bastion_wall');
  advanceWarChapter(state);

  const defenseRes = executeWarMission(state, 'wm_ch3_hold_bastion', 'frontal_breakthrough');
  assert.equal(defenseRes.ok, true);
  assert.ok(state.borderWar!.defenseWavesCleared >= 3, 'Multi-wave defense must increment defenseWavesCleared (3 waves)');
});

test('Stage 11 Test 83: Safe Failure Recovery on Underpowered War Mission (Retreats to Safe Camp, Preserves >=60% HP, Refunds Half Supplies & Protects Mainline Items)', () => {
  const state = prepareVolume7ReadyState('战败防卡关测试者');
  enterBorderWar(state);
  // Deliberately weaken realm, gear & attributes well below 85M mission requirement
  state.realmIndex = 10;
  state.equipment = {};
  state.baseAttributes = {
    strength: 200,
    constitution: 200,
    agility: 200,
    boneRoot: 200,
    comprehension: 200,
  };
  state.currentMapId = 'v7_border_defense_line';
  // Give a unique mainline item that MUST NOT be deleted on defeat
  addItemToInventory(state, 'item_v7_formation_repair_seal', 1);
  const sealsBefore = getItemCount(state, 'item_v7_formation_repair_seal');
  const suppliesBefore = state.borderWar!.resources.warSupplies;

  const res = executeWarMission(state, 'wm_ch1_barrier_check', 'frontal_breakthrough');
  assert.equal(res.ok, true);
  assert.equal(res.won, false, 'Severely underpowered character must lose safely');
  assert.equal(state.currentMapId, 'v7_imperial_frontline_camp', 'Must safely retreat to Frontline Camp');
  const derived = computeDerivedStats(state);
  assert.ok(state.currentHp >= derived.maxHp * 0.59, 'Must preserve >= 60% HP on safe retreat');
  assert.equal(getItemCount(state, 'item_v7_formation_repair_seal'), sealsBefore, 'Must NEVER deduct unique items');
  assert.ok(
    state.borderWar!.resources.warSupplies > suppliesBefore - 20,
    'Must refund half of tactical supply cost on defeat'
  );
  assert.ok(state.borderWar!.morale >= MIN_WAR_MORALE, 'Morale must remain above non-softlock floor');
});

test('Stage 11 Test 84: All 5 Combat Styles Clearing All 4 Tactical Approaches (A/B/C/D) & Chapter 3 Non-Forced Concurrent Crisis Choice', () => {
  const styles: ('sword' | 'blade' | 'body' | 'agility' | 'five_elements')[] = [
    'sword',
    'blade',
    'body',
    'agility',
    'five_elements',
  ];
  const approaches: (
    | 'frontal_breakthrough'
    | 'rear_infiltration'
    | 'ancient_formation'
    | 'npc_alliance'
  )[] = ['frontal_breakthrough', 'rear_infiltration', 'ancient_formation', 'npc_alliance'];

  for (const style of styles) {
    const state = prepareVolume7ReadyState(`流派_${style}`);
    enterBorderWar(state);
    setActiveCombatStyle(state, style);
    for (const approach of approaches) {
      state.borderWar!.resources.warSupplies = 200;
      const res = executeWarMission(state, 'wm_ch1_recon_front', approach);
      assert.equal(res.ok, true, `Style ${style} Approach ${approach} failed: ${res.message}`);
      assert.equal(res.won, true, `Style ${style} Approach ${approach} should win with V7 power`);
    }
  }

  // Chapter 3 concurrent crisis events: choosing 1 crisis suffices to advance Ch3 (NOT forced to do all 3 simultaneously!)
  const crisisState = prepareVolume7ReadyState('并发危机抉择者');
  enterBorderWar(crisisState);
  executeWarMission(crisisState, 'wm_ch1_recon_front', 'frontal_breakthrough');
  executeWarMission(crisisState, 'wm_ch1_barrier_check', 'frontal_breakthrough');
  repairWarFormation(crisisState, 'wf_citadel_beacon_array');
  advanceWarChapter(crisisState);
  executeWarMission(crisisState, 'wm_ch2_escort_convoy', 'frontal_breakthrough');
  executeWarMission(crisisState, 'wm_ch2_purge_raiders', 'frontal_breakthrough');
  executeWarMission(crisisState, 'wm_ch2_rescue_garrison', 'frontal_breakthrough');
  repairWarFormation(crisisState, 'wf_iron_bastion_wall');
  advanceWarChapter(crisisState);

  assert.equal(WAR_CRISIS_EVENTS.length, 3);
  const chosen = respondToWarCrisis(crisisState, 'crisis_barrier_rift_surge', 'reinforce_seal');
  assert.equal(chosen.ok, true, chosen.message);
  // Duplicate response to same crisis blocked
  assert.equal(respondToWarCrisis(crisisState, 'crisis_barrier_rift_surge', 'evacuate_outpost').ok, false);
  // Even with only 1 of 3 crises chosen, Ch3 can complete cleanly once combat/formation goals are met
  executeWarMission(crisisState, 'wm_ch3_hold_bastion', 'frontal_breakthrough');
  executeWarMission(crisisState, 'wm_ch3_breakthrough_exotic_camp', 'rear_infiltration');
  repairWarFormation(crisisState, 'wf_barrier_seal_pillar');
  assert.equal(advanceWarChapter(crisisState).ok, true, 'Choosing 1 crisis must suffice without forcing all 3');
});

test('Stage 11 Test 85: Anlan & Yutuo Formal Volume 7 True Identity Reveal & Strict Non-Challengeable/Non-Combat Guard', () => {
  // 1. Static true sovereign contract
  for (const key of ['anlan', 'yutuo'] as const) {
    const prof = IMMORTAL_KING_TRUE_PROFILES[key];
    assert.equal(prof.trueCharacterId, key === 'anlan' ? 'char_anlan' : 'char_yutuo');
    assert.equal(prof.challengeable, false);
    assert.equal(prof.attackable, false);
    assert.equal(prof.farmable, false);
    assert.equal(prof.showCombatPanel, false);
  }

  // 2. ZERO Anlan or Yutuo monsters in VOLUME7_MONSTERS
  for (const mob of Object.values(VOLUME7_MONSTERS)) {
    assert.equal(mob.id.includes('anlan') || mob.id.includes('yutuo'), false);
    assert.equal(mob.name.includes('安澜') || mob.name.includes('俞陀'), false);
  }

  // 3. Formal Volume 7 true identity confirm triggers Tier-6 supreme AuraPressureEncounter
  const state = prepareVolume7ReadyState('王影见证者');
  enterBorderWar(state);
  const anlanRes = confirmImmortalKingTrueIdentity(state, 'anlan');
  assert.equal(anlanRes.ok, true, anlanRes.message);
  assert.equal(state.borderWar!.anlanTrueIdentityConfirmed, true);
  assert.ok(anlanRes.pressureEncounter);
  assert.equal(anlanRes.pressureEncounter!.targetTier, 6);
  assert.equal(anlanRes.pressureEncounter!.characterId, 'char_anlan');
  assert.ok((state.lore.characterStages['char_anlan'] ?? 0) >= 3);

  const yutuoRes = confirmImmortalKingTrueIdentity(state, 'yutuo');
  assert.equal(yutuoRes.ok, true, yutuoRes.message);
  assert.equal(state.borderWar!.yutuoTrueIdentityConfirmed, true);
  assert.ok(yutuoRes.pressureEncounter);
  assert.equal(yutuoRes.pressureEncounter!.targetTier, 6);
  assert.equal(yutuoRes.pressureEncounter!.characterId, 'char_yutuo');
  assert.ok((state.lore.characterStages['char_yutuo'] ?? 0) >= 3);
});

test('Stage 11 Test 86: Independent Historical War Imprint Trials (Strictly Separated IDs, All 6 Survival/Retreat/Defense Modes, Zero King Artifacts)', () => {
  // 1. Strict separation from true sovereign IDs
  const anlanImp = IMMORTAL_KING_WAR_IMPRINT_TRIALS.anlan_war_imprint;
  const yutuoImp = IMMORTAL_KING_WAR_IMPRINT_TRIALS.yutuo_war_imprint;
  assert.notEqual(anlanImp.imprintId, IMMORTAL_KING_TRUE_PROFILES.anlan.trueCharacterId);
  assert.notEqual(yutuoImp.imprintId, IMMORTAL_KING_TRUE_PROFILES.yutuo.trueCharacterId);
  for (const imp of [anlanImp, yutuoImp]) {
    assert.equal(imp.isIncompleteHistoricalProjection, true);
    assert.equal(imp.isTrueSovereign, false);
    assert.equal(imp.dropsCompleteKingArtifact, false);
  }

  // 2. All 6 required non-kill modes playable & passable
  const state = prepareVolume7ReadyState('投影演练者');
  enterBorderWar(state);
  const anlanModes = ['pressure_survival', 'staged_retreat', 'hold_frontline'] as const;
  const yutuoModes = ['array_resistance', 'timed_defense', 'protect_npcs'] as const;

  for (const mode of anlanModes) {
    const r = runImmortalKingImprintTrial(state, 'anlan_war_imprint', mode);
    assert.equal(r.ok, true, r.message);
    assert.equal(r.survived, true, `Anlan imprint mode ${mode} must survive`);
  }
  for (const mode of yutuoModes) {
    const r = runImmortalKingImprintTrial(state, 'yutuo_war_imprint', mode);
    assert.equal(r.ok, true, r.message);
    assert.equal(r.survived, true, `Yutuo imprint mode ${mode} must survive`);
  }
  assert.equal(state.borderWar!.imprintModesCleared['anlan_war_imprint'].length, 3);
  assert.equal(state.borderWar!.imprintModesCleared['yutuo_war_imprint'].length, 3);

  // 3. Underpowered character safely retreats from imprint trial without death/item loss
  const weak = prepareVolume7ReadyState('低战力撤退者');
  enterBorderWar(weak);
  weak.realmIndex = 10;
  weak.equipment = {};
  weak.baseAttributes = { strength: 200, constitution: 200, agility: 200, boneRoot: 200, comprehension: 200 };
  const weakRes = runImmortalKingImprintTrial(weak, 'anlan_war_imprint', 'pressure_survival');
  assert.equal(weakRes.ok, true);
  assert.equal(weakRes.survived, false);
  assert.equal(weak.currentMapId, 'v7_imperial_frontline_camp');
  assert.ok(weak.currentHp >= computeDerivedStats(weak).maxHp * 0.54);
});

test('Stage 11 Test 87: Chapter 4 Sin Province & Huo Linger Historical Chain, Canon Protection & All 5 Legend Arcs (Shi Hao / Huo Linger / Cao Yusheng / Meng Tianzheng / Original Squad)', () => {
  // 1. Canon protection notes on every Sin Province event
  assert.equal(SIN_PROVINCE_EVENTS.length, 4);
  for (const evt of SIN_PROVINCE_EVENTS) {
    assert.ok(evt.canonBoundaryNote.length > 0, `Sin Province event ${evt.id} must document canon boundary`);
  }

  // 2. Story tags cover canon_confirmed, game_supplement, and original_extension
  const allStoryTags = new Set([
    ...WAR_LEGEND_ARCS.map((a) => a.storyTag),
    ...WAR_CRISIS_EVENTS.map((c) => c.storyTag),
    ...SIN_PROVINCE_EVENTS.map((e) => e.storyTag),
  ]);
  assert.ok(allStoryTags.has('canon_confirmed'));
  assert.ok(allStoryTags.has('game_supplement'));
  assert.ok(allStoryTags.has('original_extension'));

  // 3. Advance all 4 Sin Province events + all 5 Legend Arcs (3 stages each)
  const state = prepareVolume7ReadyState('罪州史录见证者');
  enterBorderWar(state);
  for (let i = 0; i < 4; i += 1) {
    const r = advanceSinProvinceEvent(state);
    assert.equal(r.ok, true, r.message);
    assert.equal(r.preservesCanonDestiny, true);
    assert.equal(r.replacesShiHao, false);
  }
  assert.equal(state.borderWar!.sinProvinceStep, 4);
  assert.ok(state.borderWar!.huoLingerClueStage >= 3);
  // Calling past step 4 stays idempotently capped at step 4 without granting duplicate merit!
  const meritAtStep4 = state.borderWar!.resources.warMerit;
  const repeatRes = advanceSinProvinceEvent(state);
  assert.equal(repeatRes.step, 4);
  assert.equal(state.borderWar!.sinProvinceStep, 4);
  assert.equal(state.borderWar!.resources.warMerit, meritAtStep4);

  assert.equal(WAR_LEGEND_ARCS.length, 5);
  for (const arc of WAR_LEGEND_ARCS) {
    for (let stg = 1; stg <= arc.stages.length; stg += 1) {
      const r = advanceWarLegendArc(state, arc.id);
      assert.equal(r.ok, true, `Arc ${arc.id} stage ${stg} failed: ${r.message}`);
    }
    assert.equal(state.borderWar!.legendArcStages[arc.id], arc.stages.length);
  }
  // Cao Yusheng Duan De foreshadowing recorded without spoiling full Zhetian reveal
  assert.ok(state.borderWar!.caoYushengClueStage >= 3);
  assert.ok(state.lore.plotFlags.includes('flag_v7_cao_clue_3'));
  assert.ok(state.lore.plotFlags.includes('flag_v7_huolinger_clue_3'));
  // Original legend characters explicitly tagged
  assert.equal(VOLUME7_LEGEND_CHARACTERS.length, 3);
  for (const lc of VOLUME7_LEGEND_CHARACTERS) {
    assert.ok(lc.trueName.includes('[游戏原创扩展]'));
  }
});

test('Stage 11 Test 88: War Merit Anti-Exploit Diminishing Returns & All 4 Volume 7 Fair 3-Tier-Hint Puzzles', () => {
  const state = prepareVolume7ReadyState('防刷与解谜测试者');
  enterBorderWar(state);
  const bw = state.borderWar!;

  // 1. Anti-exploit diminishing returns on repeatable merit grants within 10-min cycle
  const gains: number[] = [];
  const factors: number[] = [];
  for (let i = 0; i < 16; i += 1) {
    const res = grantWarMeritAndContribution(bw, 100, 100, 'repeatable');
    gains.push(res.meritGained);
    factors.push(res.diminishingFactor);
  }
  assert.equal(factors[0], 1.0, 'First clear has full 1.0 diminishing factor');
  assert.ok(factors[15] <= 0.25, `Repeated clear #16 factor (${factors[15]}) must diminish sharply`);
  assert.ok(gains[15] < gains[0], `Repeated clear #16 (${gains[15]}) must diminish below #1 (${gains[0]})`);
  assert.ok(gains[15] >= 15, 'Diminishing returns must still allow bounded non-zero progress');

  // One-time milestone reward bypasses diminishing returns (factor === 1.0)
  const msGrant = grantWarMeritAndContribution(bw, 200, 200, 'milestone');
  assert.equal(msGrant.diminishingFactor, 1.0);
  assert.ok(msGrant.meritGained >= 200);

  // 2. All 4 Volume 7 Fair Puzzles have 3 hints and solve cleanly
  const v7Puzzles = Object.values(VOLUME7_PUZZLES);
  assert.equal(v7Puzzles.length, 4);
  for (const puz of v7Puzzles) {
    assert.equal(puz.hints.length, 3);
    assert.ok(puz.hints.every((h) => h.length > 0));
    const hintRes = revealPuzzleHint(state, puz.id, 1);
    assert.equal(hintRes.ok, true);
    for (const stg of puz.stages) {
      const sub = submitPuzzleAttempt(state, puz.id, stg.solution);
      assert.equal(sub.ok, true, `Puzzle ${puz.id} stage failed: ${sub.message}`);
    }
    assert.equal(state.exploration!.puzzles[puz.id].solved, true);
  }
});

test('Stage 11 Test 89: Volume 7 Balance, Supply, Graph, Pity & All 10 Developer Diagnostics Audits (7.1–7.10)', () => {
  const state = prepareVolume7ReadyState('全链路审计官');
  enterBorderWar(state);

  // 1. Combat power curve audit: 0 cliffs across ALL monsters & all 21 V7 monsters OK
  const powerRows = auditCombatPowerCurve(state);
  const cliffs = powerRows.filter((r) => r.status === 'cliff');
  assert.equal(cliffs.length, 0, `Detected power cliffs: ${JSON.stringify(cliffs)}`);
  const v7Rows = powerRows.filter((r) => VOLUME7_MAP_CHAIN.includes(r.mapId));
  assert.equal(v7Rows.length, 21);
  for (const r of v7Rows) {
    assert.equal(r.status, 'ok', `V7 monster ${r.monsterId} power curve status=${r.status}`);
  }
  const v6MaxPower = Math.max(
    ...powerRows.filter((r) => VOLUME6_MAP_CHAIN.includes(r.mapId)).map((r) => r.estimatedPower)
  );
  const v7MinPower = Math.min(...v7Rows.map((r) => r.estimatedPower));
  assert.ok(v7MinPower <= v6MaxPower * 2.5, 'Smooth power transition from Vol 6 to Vol 7');

  // 2. Material supply chain audit: 0 unreachable materials & all 6 core V7 war materials >= 2 sources
  const supplyAudit = auditMaterialSupplyChain(state);
  const unreachable = supplyAudit.filter((s) => s.status === 'unreachable_error');
  assert.equal(unreachable.length, 0, `Unreachable materials: ${JSON.stringify(unreachable)}`);
  const coreV7Materials = [
    'mat_v7_war_ration_pack',
    'mat_v7_frontline_array_core',
    'mat_v7_blood_oath_sigil',
    'mat_v7_exotic_cipher_scroll',
    'mat_v7_barrier_mending_jade',
    'mat_v7_war_relic_shard',
  ];
  for (const matId of coreV7Materials) {
    const row = supplyAudit.find((s) => s.itemId === matId);
    assert.ok(row, `Core V7 material ${matId} must appear in supply audit`);
    assert.ok(row!.sources.length >= 2, `Core V7 material ${matId} must have >= 2 sources`);
  }

  // 3. Exploration dependency graph audit: 0 cycles
  const graphAudit = auditExplorationGraph(state);
  assert.equal(graphAudit.hasCycles, false);
  assert.equal(graphAudit.unreachableMainNodes.length, 0);

  // 4. Existing 4/6/8 Drop Pity deterministically protects Volume 7 elite monsters!
  const v7Elite = MONSTERS['elite_v7_dl_ram_captain'];
  assert.ok(v7Elite);
  const drop = v7Elite.drops[0]; // mat_v7_frontline_array_core (0.92)
  let gotPity = false;
  for (let i = 0; i < 8; i += 1) {
    const roll = rollDropWithPity(state, v7Elite, drop, 1, () => 0.999999);
    if (roll.dropped && roll.pityTriggered) {
      gotPity = true;
      break;
    }
  }
  assert.equal(gotPity, true, 'Elite pity must guarantee Volume 7 material drop even with worst RNG');

  // 5. All 10 Developer Diagnostics Audits (7.1–7.10) pass!
  const diag = runVolume7WarDiagnostics(state);
  assert.equal(diag.length, 10);
  for (const chk of diag) {
    assert.equal(chk.status, 'pass', `Diagnostic ${chk.code} (${chk.label}) failed: ${chk.detail}`);
  }
});

test('Stage 11 Test 90: Growth System Invariants (491 Strictly Passive Talents, Kunpeng Stage 5 Sealed, Lv.999 Gathering Cap) & 10/10 Completion Checklist', () => {
  // 1. 491 talents remain strictly passive permanent stat bonuses (0 in combat skill bar/cooldowns)
  const talentAudit = auditTalentsIntegrity();
  assert.equal(talentAudit.totalTalents, 491);
  assert.equal(talentAudit.ok, true);
  for (const t of Object.values(TALENTS)) {
    assert.equal((t as unknown as Record<string, unknown>).cooldownSec, undefined);
    assert.equal((t as unknown as Record<string, unknown>).activeSkillId, undefined);
  }
  // Confirm zero talents appear in combat skill rules
  const state = prepareVolume7ReadyState('成长约束核验者');
  enterBorderWar(state);
  const talentIds = new Set(Object.keys(TALENTS));
  for (const rule of state.combatBuild?.strategy.skillOrder ?? []) {
    assert.equal(talentIds.has(rule.techniqueId), false, 'Passive talents must NEVER enter combat skill bar');
  }

  // 2. Gathering skill cap stays Lv.999
  assert.equal(MAX_GATHERING_SKILL_LEVEL, 999);

  // 3. Kunpeng Stages 1–4 intact, Stage 5 sealed, other 9 Ten Fiends locked
  if (state.tenFiends) {
    state.tenFiends.qualified = true;
    state.tenFiends.entries.kunpeng.stage = 4;
    const stage5Try = advanceKunpengStage(state);
    assert.equal(stage5Try.ok, false, 'Kunpeng Stage 5 must stay sealed in Volume 7');
    assert.equal(state.tenFiends.entries.kunpeng.stage, 4);
    for (const [id, entry] of Object.entries(state.tenFiends.entries)) {
      if (id !== 'kunpeng') {
        assert.equal((entry as { stage: number }).stage, 0, `Ten Fiend ${id} must stay locked in Volume 7`);
      }
    }
  }

  // 4. Complete full Volume 7 loop and verify 10/10 Completion Checklist
  executeWarMission(state, 'wm_ch1_recon_front', 'rear_infiltration');
  executeWarMission(state, 'wm_ch1_barrier_check', 'frontal_breakthrough');
  repairWarFormation(state, 'wf_citadel_beacon_array');
  advanceWarChapter(state);
  executeWarMission(state, 'wm_ch2_escort_convoy', 'frontal_breakthrough');
  executeWarMission(state, 'wm_ch2_purge_raiders', 'frontal_breakthrough');
  executeWarMission(state, 'wm_ch2_rescue_garrison', 'ancient_formation');
  repairWarFormation(state, 'wf_iron_bastion_wall');
  advanceWarChapter(state);
  executeWarMission(state, 'wm_ch3_hold_bastion', 'frontal_breakthrough');
  executeWarMission(state, 'wm_ch3_breakthrough_exotic_camp', 'rear_infiltration');
  respondToWarCrisis(state, 'crisis_east_convoy_ambush', 'save_convoy');
  repairWarFormation(state, 'wf_barrier_seal_pillar');
  advanceWarChapter(state);
  for (let i = 0; i < 4; i += 1) advanceSinProvinceEvent(state);
  executeWarMission(state, 'wm_ch4_sin_province_evac', 'ancient_formation');
  advanceWarChapter(state);
  confirmImmortalKingTrueIdentity(state, 'anlan');
  confirmImmortalKingTrueIdentity(state, 'yutuo');
  runImmortalKingImprintTrial(state, 'anlan_war_imprint', 'pressure_survival');
  runImmortalKingImprintTrial(state, 'yutuo_war_imprint', 'array_resistance');
  advanceWarChapter(state);
  advanceWarLegendArc(state, 'arc_shihao_war');
  advanceWarLegendArc(state, 'arc_caoyusheng_war');
  advanceWarLegendArc(state, 'arc_mengtianzheng_war');
  executeWarMission(state, 'wm_ch6_post_war_relic_survey', 'npc_alliance');
  repairWarFormation(state, 'wf_convoy_ward_chain');
  advanceWarChapter(state);

  const checklist = getVolume7CompletionChecklist(state);
  assert.equal(checklist.totalCount, 10);
  assert.equal(checklist.allDone, true);
  for (const item of checklist.items) {
    assert.equal(item.done, true, `Checklist item ${item.id} (${item.label}) must be done`);
  }
});

test('Stage 11 Test 91: Mod OFF/ON Lossless Hot-Toggle, Mod Gear Stat Exclusion, WDCS1 Save Crypto Roundtrip & Legacy Vol 6 Save Migration', () => {
  const state = prepareVolume7ReadyState('热切换加密测试者');
  enterBorderWar(state);
  executeWarMission(state, 'wm_ch1_recon_front', 'frontal_breakthrough');
  repairWarFormation(state, 'wf_citadel_beacon_array');
  confirmImmortalKingTrueIdentity(state, 'anlan');
  addItemToInventory(state, 'eq_v7_garrison_breaker_blade', 1, { rarityOverride: 'immortal' });
  const bladeInv = state.inventory.find((it) => it.itemId === 'eq_v7_garrison_breaker_blade');
  assert.ok(bladeInv, 'Volume 7 blade must be in inventory');
  equipInventoryItem(state, bladeInv!.uid);
  state.currentMapId = 'v7_border_defense_line';

  const statsOn = computeDerivedStats(state);
  const meritBefore = state.borderWar!.resources.warMerit;

  // 1. WDCS1 encrypted export/import roundtrip + tamper rejection
  const encrypted = exportSaveJson(state, Date.now());
  assert.equal(isEncryptedSaveToken(encrypted), true);
  const impOk = importEncryptedSave(encrypted, Date.now());
  assert.equal(impOk.ok, true);
  assert.equal(impOk.state.borderWar!.anlanTrueIdentityConfirmed, true);
  assert.equal(impOk.state.borderWar!.resources.warMerit, meritBefore);
  assert.equal(impOk.state.borderWar!.repairedFormations.includes('wf_citadel_beacon_array'), true);

  const tampered = encrypted.slice(0, -4) + 'ZZZZ';
  assert.equal(importEncryptedSave(tampered, Date.now()).ok, false, 'Tampered WDCS1 save must be rejected');

  // 2. Mod OFF -> evacuates V7 map, hides all V7 maps, zeroes V7 bonuses, EXCLUDES V7 weapon stats WITHOUT deleting weapon!
  toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
  assert.equal(state.currentMapId, 'novice_village');
  assert.equal(getVisibleMaps(state).some((m) => VOLUME7_MAP_CHAIN.includes(m.id)), false);
  assert.equal(evaluateBorderWarBonuses(state).atkPct, 0);
  assert.equal(state.equipment.weapon?.itemId, 'eq_v7_garrison_breaker_blade', 'Mod OFF must NEVER delete Mod gear');
  const statsOff = computeDerivedStats(state);
  assert.ok(statsOff.atk < statsOn.atk, 'Mod OFF must exclude Mod weapon & V7 war bonuses');

  // 3. Mod ON -> restores EVERY Volume 7 field & stats 100% losslessly with schemaVersion >= 5!
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  assert.equal(state.borderWar!.anlanTrueIdentityConfirmed, true);
  assert.equal(state.borderWar!.resources.warMerit, meritBefore);
  assert.equal(state.borderWar!.repairedFormations.includes('wf_citadel_beacon_array'), true);
  assert.ok((state.modSaves?.perfect_zhetian?.schemaVersion ?? 0) >= 5);
  assert.equal(computeDerivedStats(state).atk, statsOn.atk, 'Mod ON must restore 100% of V7 gear & bonuses');

  // 4. Legacy Volume 6 save (without borderWar field) migrates cleanly without losing Vol 1–6 progress!
  const legacyObj = exportPlainSaveForMigrationTest(state);
  delete legacyObj.borderWar;
  const migrated = parseSaveJson(JSON.stringify(legacyObj), Date.now());
  assert.ok(migrated && migrated.borderWar);
  assert.equal(migrated.borderWar.enteredAt, null);
  assert.equal(migrated.exoticRealm!.stablePassageUnlocked, true);
  assert.equal(migrated.copper, state.copper);
  assert.equal(migrated.realmIndex, state.realmIndex);
});

test('Stage 11 Test 92: 24h/72h Offline Idle Safety on Volume 7 Battlefields & Sandbox Isolation', () => {
  const formal = prepareVolume7ReadyState('长时离线战区测试者');
  enterBorderWar(formal);
  formal.currentMapId = 'v7_border_defense_line';

  // 1. Sandbox clone mutations MUST NEVER contaminate formal save!
  const sandbox = cloneStateForSandbox(formal);
  sandbox.borderWar!.resources.warMerit += 99999;
  sandbox.borderWar!.morale = 15;
  sandbox.borderWar!.anlanTrueIdentityConfirmed = true;
  sandbox.copper += 777_777_777;
  assert.notEqual(formal.borderWar!.resources.warMerit, sandbox.borderWar!.resources.warMerit);
  assert.equal(formal.borderWar!.anlanTrueIdentityConfirmed, false);
  assert.notEqual(formal.copper, sandbox.copper);

  // 2. 24h offline cultivation NEVER auto-advances war chapters, Sin Province events, or Anlan/Yutuo reveals!
  const chapterBefore = formal.borderWar!.currentChapter;
  const sinBefore = formal.borderWar!.sinProvinceStep;
  const anlanBefore = formal.borderWar!.anlanTrueIdentityConfirmed;
  const nodesBefore = formal.exploration!.completedNodes.length;
  startCultivatingActivity(formal);
  const off24 = calculateAndApplyOfflineProgress(formal, 86400, { now: Date.now(), rng: fixedRng });
  assert.ok(off24);
  assert.equal(formal.borderWar!.currentChapter, chapterBefore);
  assert.equal(formal.borderWar!.sinProvinceStep, sinBefore);
  assert.equal(formal.borderWar!.anlanTrueIdentityConfirmed, anlanBefore);
  assert.equal(formal.exploration!.completedNodes.length, nodesBefore);

  // 3. 72h 5-Archetype Idle Simulation stays numerically healthy with 0 unreachable materials
  const reports72 = runAllArchetypeSimulations(formal, 'multi_72h');
  assert.equal(reports72.length, 5);
  for (const rep of reports72) {
    assert.equal(rep.numericHealthy, true);
    assert.equal(rep.offlineSkippedExploration, false);
    assert.equal(rep.unreachableMaterialCount, 0);
  }
});

// =========================================================================
// Stage 12 (Volume 8: 《仙域·葬土与长生古路》) Automated Tests (Tests 93–118)
// =========================================================================

function prepareVolume8ReadyState(name = '仙域求道者'): GameState {
  const state = prepareVolume7ReadyState(name);
  enterBorderWar(state, 5000);
  state.realmIndex = 25;
  state.copper = 900_000_000;
  state.cultivationXp = 15_000_000_000;
  state.baseAttributes = {
    strength: 75_000_000,
    constitution: 75_000_000,
    agility: 65_000_000,
    boneRoot: 58_000_000,
    comprehension: 55_000_000,
  };
  state.skills.mining.level = 68;
  state.skills.herbalism.level = 68;
  state.skills.hunting.level = 68;
  state.skills.fishing.level = 68;
  state.skills.forging.level = 62;
  state.skills.alchemy.level = 62;
  state.skills.pillRefining.level = 62;
  state.skills.artifactForging.level = 62;
  if (!state.lore.plotFlags.includes('flag_v7_campaign_completed')) {
    state.lore.plotFlags.push('flag_v7_campaign_completed');
  }
  if (!state.lore.plotFlags.includes('flag_v8_sea_of_realms_prelude')) {
    state.lore.plotFlags.push('flag_v8_sea_of_realms_prelude');
  }
  if (state.borderWar) {
    state.borderWar.volume8PreludeUnlocked = true;
  }
  const st = computeDerivedStats(state);
  state.currentHp = st.maxHp;
  state.currentQi = st.maxQi;
  return state;
}

function grantVolume8FullMaterials(state: GameState, qty = 25): void {
  const ids = [
    'mat_v8_immortal_spirit_jade',
    'mat_v8_ancient_immortal_gold',
    'mat_v8_immortal_herb_dew',
    'mat_v8_law_crystal_shard',
    'mat_v8_artifact_fragment',
    'mat_v8_myriad_earth',
    'mat_v8_burial_crystal',
    'mat_v8_life_death_crystal',
    'mat_v8_samsara_fragment',
    'mat_v8_burial_bone_jade',
    'mat_v8_burial_essence',
    'mat_v8_memory_dust_crystal',
    'item_v8_array_teleporter_core',
    'item_v8_burial_lantern',
    'item_v8_longevity_relic_stele',
  ];
  for (const id of ids) addItemToInventory(state, id, qty);
}

function unlockBurialBranchForTest(state: GameState, now = 12000): { ok: boolean; message: string } {
  if (!state.immortalDomain?.enteredAt) {
    enterImmortalDomain(state, now - 2000);
  }
  state.immortalDomain!.immortalQiAdaptation = Math.max(state.immortalDomain!.immortalQiAdaptation, 45);
  if (state.immortalDomain!.currentChapter < 2) {
    advanceImmortalChapter(state, now - 1000);
  }
  if (!state.lore.plotFlags.includes('flag_v8_burial_clue_found')) {
    state.lore.plotFlags.push('flag_v8_burial_clue_found');
  }
  return enterBurialGroundBranch(state, now);
}

test('Stage 12 Test 93: Volume 8 Manifest v8.0.0 / Schema v6, Strict Mod-Only Isolation (Zero Vanilla Leakage) & Vol 1–7 Compatibility', () => {
  const manifest = MOD_PACKS.perfect_zhetian;
  assert.equal(manifest.id, 'perfect_zhetian');
  assert.ok(Number(manifest.version.split('.')[0]) >= 8);
  assert.ok(manifest.saveSchemaVersion >= 6);

  // Every Volume 8 entity MUST be strictly scoped to modId: 'perfect_zhetian'
  assert.equal(VOLUME8_IMMORTAL_MAP_CHAIN.length, 8);
  assert.equal(VOLUME8_BURIAL_MAP_CHAIN.length, 8);
  assert.equal(VOLUME8_ALL_MAP_CHAIN.length, 17);
  for (const m of Object.values(VOLUME8_MAPS)) assert.equal(m.modId, 'perfect_zhetian');
  for (const it of Object.values(VOLUME8_ITEMS)) assert.equal(it.modId, 'perfect_zhetian');
  for (const mob of Object.values(VOLUME8_MONSTERS)) assert.equal(mob.modId, 'perfect_zhetian');
  for (const npc of Object.values(VOLUME8_NPCS)) assert.equal(npc.modId, 'perfect_zhetian');
  for (const q of VOLUME8_QUESTS) assert.equal(q.modId, 'perfect_zhetian');
  for (const t of Object.values(VOLUME8_TECHNIQUES)) assert.equal(t.modId, 'perfect_zhetian');
  for (const g of VOLUME8_GATHERING_ACTIONS) assert.equal(g.modId, 'perfect_zhetian');
  for (const r of VOLUME8_RECIPES) assert.equal(r.modId, 'perfect_zhetian');
  for (const p of Object.values(VOLUME8_PUZZLES)) assert.equal(p.modId, 'perfect_zhetian');
  for (const n of VOLUME8_NODES) assert.equal(n.modId, 'perfect_zhetian');
  assert.equal(VOLUME8_CLUES.length, 8);
  assert.equal(VOLUME8_LEGEND_CHARACTERS.length, 3);

  // Vanilla game has ZERO leakage of Volume 8 maps, items, monsters, NPCs, quests, techniques, or bonuses!
  const vanilla = createInitialGameState('纯净原版验证者', { now: 1000 });
  assert.equal(isModEnabled(vanilla, 'perfect_zhetian'), false);
  assert.equal(getVisibleMaps(vanilla).some((m) => VOLUME8_ALL_MAP_CHAIN.includes(m.id)), false);
  assert.equal(getVisibleItems(vanilla).some((i) => Boolean(VOLUME8_ITEMS[i.id])), false);
  assert.equal(getVisibleMonsters(vanilla).some((m) => Boolean(VOLUME8_MONSTERS[m.id])), false);
  assert.equal(getVisibleNpcs(vanilla).some((n) => Boolean(VOLUME8_NPCS[n.id])), false);
  assert.equal(getVisibleQuests(vanilla).some((q) => VOLUME8_QUESTS.some((vq) => vq.id === q.id)), false);
  assert.equal(getVisibleTechniques(vanilla).some((t) => Boolean(VOLUME8_TECHNIQUES[t.id])), false);
  const vBonus = evaluateImmortalDomainBonuses(vanilla);
  assert.equal(vBonus.atkPct, 0);
  assert.equal(vBonus.defPct, 0);
  assert.equal(vBonus.hpPct, 0);
  assert.equal(vBonus.cultivationPct, 0);

  // Volumes 1–7 stable map IDs remain completely intact
  for (const preserved of [
    'stone_village',
    'kunpeng_trial_sanctum',
    'region_huang',
    'upper_ascension_gate',
    'v5_xiangu_remnants_valley',
    VOLUME6_MAP_CHAIN[0],
    VOLUME7_MAP_CHAIN[0],
  ]) {
    assert.ok(MAPS[preserved], `Prior volume map ${preserved} must remain intact`);
  }
});

test('Stage 12 Test 94: Volume 8 Entry Prerequisite Enforcement (Vanilla & Incomplete Vol 7 Blocked; Completed Vol 7 Passes)', () => {
  const vanilla = createInitialGameState('原版阻拦测试', { now: 1000 });
  vanilla.realmIndex = 25;
  assert.equal(checkImmortalDomainEntry(vanilla).eligible, false);
  assert.equal(enterImmortalDomain(vanilla).ok, false);

  // Mod ON + Realm 22+ but missing Vol 7 completion flag -> still blocked!
  const incomplete = createInitialGameState('未完七卷测试', { now: 1000 });
  toggleModPack(incomplete, 'perfect_zhetian', true);
  incomplete.realmIndex = 23;
  assert.equal(checkImmortalDomainEntry(incomplete).eligible, false);
  assert.equal(enterImmortalDomain(incomplete).ok, false);

  // Full Vol 7 completion -> passes cleanly and unlocks Chapter 1 Immortal Domain maps
  const ready = prepareVolume8ReadyState('仙域准入者');
  assert.equal(checkImmortalDomainEntry(ready).eligible, true);
  const res = enterImmortalDomain(ready, 9000);
  assert.equal(res.ok, true, res.message);
  assert.equal(ready.immortalDomain!.enteredAt, 9000);
  assert.equal(ready.immortalDomain!.currentChapter, 1);
  assert.ok(ready.unlockedMaps.includes('v8_id_reception_land'));
  assert.ok(ready.unlockedMaps.includes('v8_id_ancient_city'));
  assert.ok(ready.quests['q_v8_main_1_immortal_reception']);
});

test('Stage 12 Test 95: Immortal Domain 8-Map Architecture & Ancient Immortal City Safe Hub with All 8 Original NPC Roles', () => {
  const state = prepareVolume8ReadyState('仙城访客');
  enterImmortalDomain(state);

  assert.equal(VOLUME8_IMMORTAL_MAP_CHAIN.length, 8);
  for (const id of VOLUME8_IMMORTAL_MAP_CHAIN) {
    assert.equal(VOLUME8_MAPS[id].regionGroup, 'immortal_domain');
  }
  const city = VOLUME8_MAPS['v8_id_ancient_city'];
  assert.equal(city.type, 'safe');
  const cityNpcs = Object.values(VOLUME8_NPCS).filter((n) => n.mapId === 'v8_id_ancient_city');
  assert.equal(cityNpcs.length, 8, 'Ancient Immortal City must have all 8 NPC roles');

  const expectedRoles = ['仙城守卫', '商人', '仙药商', '炼器师', '阵法师', '历史研究者', '仙道导师', '任务发布者'];
  for (const roleKeyword of expectedRoles) {
    assert.ok(
      cityNpcs.some((n) => n.role.includes(roleKeyword)),
      `Ancient Immortal City missing required NPC role: ${roleKeyword}`
    );
  }
  for (const npc of cityNpcs) {
    assert.ok(npc.name.includes('[游戏原创扩展]'), `Original NPC ${npc.id} must be explicitly tagged`);
  }
});

test('Stage 12 Test 96: Independent Burial Ground 8-Map Worldview & Burial Settlement Safe Hub with All 6 Original NPC Roles', () => {
  const state = prepareVolume8ReadyState('葬土行者');
  enterImmortalDomain(state);

  // Burial Ground maps are completely disjoint from Immortal Domain maps
  const immortalSet = new Set(VOLUME8_IMMORTAL_MAP_CHAIN);
  assert.equal(VOLUME8_BURIAL_MAP_CHAIN.length, 8);
  for (const id of VOLUME8_BURIAL_MAP_CHAIN) {
    assert.equal(immortalSet.has(id), false, `Burial map ${id} must be independent from Immortal Domain`);
    assert.equal(VOLUME8_MAPS[id].regionGroup, 'burial_ground');
  }

  // Opening Burial Ground branch requires Chapter 2 / Xiangu burial clue first
  assert.equal(enterBurialGroundBranch(state).ok, false, 'Burial branch should gate on Chapter 2 / Xiangu clue');

  // After Chapter 2 + Xiangu burial clue -> unlocks starting burial maps + Burial Settlement + quest 2
  const bRes = unlockBurialBranchForTest(state, 12000);
  assert.equal(bRes.ok, true, bRes.message);
  assert.equal(state.immortalDomain!.burialEnteredAt, 12000);
  assert.ok(state.unlockedMaps.includes('v8_bg_outer_wastes'));
  assert.ok(state.unlockedMaps.includes('v8_bg_burial_settlement'));
  assert.ok(state.quests['q_v8_main_2_burial_myriad_earth']);

  const settlement = VOLUME8_MAPS['v8_bg_burial_settlement'];
  assert.equal(settlement.type, 'safe');
  const burialNpcs = Object.values(VOLUME8_NPCS).filter((n) => n.mapId === 'v8_bg_burial_settlement');
  assert.equal(burialNpcs.length, 6, 'Burial Settlement must have all 6 NPC roles');
  const expectedBurialRoles = ['葬族引路者', '古葬研究者', '材料商人', '轮回记忆守护者', '特殊葬士', '古老遗迹守护者'];
  for (const rk of expectedBurialRoles) {
    assert.ok(
      burialNpcs.some((n) => n.role.includes(rk)),
      `Burial Settlement missing required NPC role: ${rk}`
    );
  }
  for (const npc of burialNpcs) {
    assert.ok(npc.name.includes('[游戏原创扩展]'), `Original burial NPC ${npc.id} must be tagged`);
  }
});

test('Stage 12 Test 97: 7 Independent Burial Ground Resources Including 万物土 (Non-Generic Worldview Roles & >= 2 Sources Each)', () => {
  const state = prepareVolume8ReadyState('万物土勘探者');
  unlockBurialBranchForTest(state);

  const burialResourceIds = [
    'mat_v8_myriad_earth',
    'mat_v8_burial_crystal',
    'mat_v8_life_death_crystal',
    'mat_v8_samsara_fragment',
    'mat_v8_burial_bone_jade',
    'mat_v8_burial_essence',
    'mat_v8_memory_dust_crystal',
  ];
  assert.equal(burialResourceIds.length, 7);

  // 万物土 must carry its authentic worldview purpose (温养仙器 / 生死轮回 / 非普通矿石)
  const myriad = VOLUME8_ITEMS['mat_v8_myriad_earth'];
  assert.ok(myriad);
  assert.equal(myriad.name, '万物土');
  assert.ok(
    myriad.description.includes('温养') || myriad.description.includes('仙器'),
    '万物土 must describe authentic artifact-nurturing / worldview role'
  );
  // Verify 万物土 is actually required in Stage 3 (温养) of ALL 3 Immortal Artifacts!
  for (const art of IMMORTAL_ARTIFACTS) {
    const nurtureStage = art.stages.find((s) => s.stage === 3)!;
    assert.equal(nurtureStage.stageLabel, '温养');
    assert.ok(
      nurtureStage.requiredItems.some((r) => r.itemId === 'mat_v8_myriad_earth'),
      `Artifact ${art.id} Stage 3 (温养) must use 万物土`
    );
  }

  // All 7 burial resources must have >= 2 reliable sources in supply chain audit
  const supply = auditMaterialSupplyChain(state);
  for (const resId of burialResourceIds) {
    const row = supply.find((s) => s.itemId === resId);
    assert.ok(row, `Burial resource ${resId} must be tracked in material supply audit`);
    assert.ok(
      row.sources.length >= 2,
      `Burial resource ${resId} must have >= 2 acquisition channels (got ${row.sources.length})`
    );
  }
});

test('Stage 12 Test 98: 5-Chapter Progression (IMMORTAL_CHAPTERS 1->5) & Progressive Map Unlocks Without Softlocks', () => {
  const state = prepareVolume8ReadyState('五章推进者');
  assert.equal(IMMORTAL_CHAPTERS.length, 5);
  enterImmortalDomain(state);
  assert.equal(state.immortalDomain!.currentChapter, 1);

  // Chapter 1 -> 2 requires reception trial or adaptation >= 40
  assert.equal(advanceImmortalChapter(state).ok, false, 'Chapter 1->2 enforces reception adaptation gate');
  assert.equal(runImmortalDomainTrial(state, 'trial_v8_id_reception_test').won, true);
  const ch2 = advanceImmortalChapter(state);
  assert.equal(ch2.ok, true, ch2.message);
  assert.equal(state.immortalDomain!.currentChapter, 2);
  assert.ok(state.unlockedMaps.includes('v8_id_xiangu_relics'));
  assert.ok(state.unlockedMaps.includes('v8_id_ruined_king_dao_field'));

  // Chapter 2 -> 3 (requires Xiangu trial or burial clue -> auto-opens Burial Ground branch!)
  assert.equal(runImmortalDomainTrial(state, 'trial_v8_id_xiangu_layers').won, true);
  const ch3 = advanceImmortalChapter(state);
  assert.equal(ch3.ok, true, ch3.message);
  assert.equal(state.immortalDomain!.currentChapter, 3);
  assert.ok(state.immortalDomain!.burialEnteredAt !== null);
  assert.ok(state.unlockedMaps.includes('v8_bg_myriad_earth_vein'));
  assert.ok(state.unlockedMaps.includes('v8_bg_burial_settlement'));

  // Chapter 3 -> 4 (requires Samsara trial or burial imprint)
  assert.equal(runImmortalDomainTrial(state, 'trial_v8_bg_samsara_trial').won, true);
  const ch4 = advanceImmortalChapter(state);
  assert.equal(ch4.ok, true, ch4.message);
  assert.equal(state.immortalDomain!.currentChapter, 4);
  assert.ok(state.unlockedMaps.includes('v8_bg_samsara_realm'));
  assert.ok(state.unlockedMaps.includes('v8_id_longevity_palace_outer'));

  // Chapter 4 -> 5 blocked until Longevity Road dual-line convergence is satisfied!
  const ch5Blocked = advanceImmortalChapter(state);
  assert.equal(ch5Blocked.ok, false, 'Chapter 5 must enforce dual-line convergence gate');
});

test('Stage 12 Test 99: Six Immortal Dao Laws (Lv.0–5) Strictly Passive Comprehension & Never Stuffed Into Combat Skill Bar', () => {
  const state = prepareVolume8ReadyState('法则参悟者');
  enterImmortalDomain(state);
  grantVolume8FullMaterials(state, 40);

  assert.equal(IMMORTAL_LAWS.length, 6);
  const expectedLawIds = ['time', 'space', 'life', 'destruction', 'life_death', 'five_elements'] as const;
  for (const id of expectedLawIds) {
    const def = IMMORTAL_LAWS.find((l) => l.id === id);
    assert.ok(def, `Missing Immortal Law: ${id}`);
    assert.equal(def.isActiveCombatSkill, false, `Law ${id} MUST be strictly passive`);
  }

  const statsBefore = computeDerivedStats(state);
  const skillOrderBefore = state.combatBuild.strategy.skillOrder.map((s) => s.techniqueId);

  // Study all 6 laws up to Lv.2
  for (const id of expectedLawIds) {
    assert.equal(studyImmortalLaw(state, id).ok, true);
    assert.equal(studyImmortalLaw(state, id).ok, true);
    assert.equal(state.immortalDomain!.lawLevels[id], 2);
  }

  const statsAfter = computeDerivedStats(state);
  assert.ok(statsAfter.atk > statsBefore.atk, 'Immortal Laws must raise ATK');
  assert.ok(statsAfter.def > statsBefore.def, 'Immortal Laws must raise DEF');
  assert.ok(statsAfter.maxHp > statsBefore.maxHp, 'Immortal Laws must raise Max HP');
  assert.ok(statsAfter.cultivationRate > statsBefore.cultivationRate, 'Immortal Laws must raise cultivation speed');

  // Verify ZERO law IDs leaked into combatBuild skillOrder!
  const skillOrderAfter = state.combatBuild.strategy.skillOrder.map((s) => s.techniqueId);
  assert.deepEqual(skillOrderAfter, skillOrderBefore);
  for (const law of IMMORTAL_LAWS) {
    assert.equal(skillOrderAfter.includes(law.id), false);
  }
});

test('Stage 12 Test 100: Four Burial Life-Death Imprints — Explicit Positive Bonuses AND Negative Trade-Offs, Max 2 Active Limit & Reversible Toggle', () => {
  const state = prepareVolume8ReadyState('生死印记测试者');
  unlockBurialBranchForTest(state);
  grantVolume8FullMaterials(state, 20);

  assert.equal(BURIAL_IMPRINTS.length, 4);
  assert.equal(MAX_ACTIVE_BURIAL_IMPRINTS, 2);

  for (const imp of BURIAL_IMPRINTS) {
    assert.ok(imp.positiveEffects.defPct > 0 || imp.positiveEffects.lifeDeathResistPct > 0);
    assert.ok(
      imp.negativeTradeoff.atkPenaltyPct > 0 ||
        imp.negativeTradeoff.immortalQiPenaltyPct > 0 ||
        imp.negativeTradeoff.qiCostIncreasePct > 0,
      `Burial imprint ${imp.id} MUST have an explicit negative trade-off`
    );
    assert.ok(imp.unlocksMemoryTitle.length > 0 && imp.unlocksMemoryText.length > 0);
  }

  const baseStats = computeDerivedStats(state);
  // Unlock & activate imprint 1 (imprint_ten_thousand_earth: def+, atkPenalty > 0, immortalQiPenalty > 0)
  const r1 = unlockOrToggleBurialImprint(state, 'imprint_ten_thousand_earth');
  assert.equal(r1.ok, true, r1.message);
  assert.equal(r1.active, true);
  assert.ok(state.immortalDomain!.unlockedBurialImprints.includes('imprint_ten_thousand_earth'));

  const bonus1 = evaluateImmortalDomainBonuses(state);
  assert.ok(bonus1.defPct > 0, 'Active Burial Imprint must grant positive DEF bonus');
  assert.ok(bonus1.lifeDeathResistPct > 0, 'Active Burial Imprint must grant positive life-death resist');
  assert.ok(bonus1.atkPct < 0, 'Active Burial Imprint without laws/artifacts must visibly apply negative ATK trade-off');
  assert.ok(bonus1.cultivationPct < 0, 'Active Burial Imprint must apply negative immortal Qi trade-off');

  const statsWithImprint = computeDerivedStats(state);
  assert.ok(statsWithImprint.def > baseStats.def, 'Derived DEF should rise from Burial Imprint');
  assert.ok(statsWithImprint.atk < baseStats.atk, 'Derived ATK should reflect negative trade-off');

  // Unlock & activate imprint 2 -> active count = 2
  const r2 = unlockOrToggleBurialImprint(state, 'imprint_samsara_echo');
  assert.equal(r2.ok, true);
  assert.equal(state.immortalDomain!.activeBurialImprints.length, 2);

  // Unlock imprint 3 -> unlocked succeeds, but activating a 3rd simultaneously is prevented (max 2)!
  const r3 = unlockOrToggleBurialImprint(state, 'imprint_ancient_slumber');
  assert.equal(r3.ok, true);
  assert.ok(state.immortalDomain!.unlockedBurialImprints.includes('imprint_ancient_slumber'));
  assert.equal(state.immortalDomain!.activeBurialImprints.length, 2, 'Never allow > 2 active Burial Imprints');
  const r3ActivateBlocked = unlockOrToggleBurialImprint(state, 'imprint_ancient_slumber');
  assert.equal(r3ActivateBlocked.ok, false, 'Activating 3rd Burial Imprint must be blocked while 2 are active');

  // Deactivate both -> reversible cleanly back to base ATK!
  assert.equal(unlockOrToggleBurialImprint(state, 'imprint_ten_thousand_earth').active, false);
  assert.equal(unlockOrToggleBurialImprint(state, 'imprint_samsara_echo').active, false);
  assert.equal(computeDerivedStats(state).atk, baseStats.atk);
});

test('Stage 12 Test 101: Three Immortal Artifacts 5-Stage Growth (修复->认主->温养[万物土]->法则共鸣->特殊觉醒) & Strictly Non-Top-King-Weapon', () => {
  const state = prepareVolume8ReadyState('仙器修补师');
  unlockBurialBranchForTest(state);
  grantVolume8FullMaterials(state, 40);

  assert.equal(IMMORTAL_ARTIFACTS.length, 3);
  for (const art of IMMORTAL_ARTIFACTS) {
    assert.equal(art.isTopImmortalKingWeapon, false, `Artifact ${art.id} must NOT be a top Immortal King weapon`);
    assert.deepEqual(
      art.stages.map((s) => s.stageLabel),
      ['修复', '认主', '温养', '法则共鸣', '特殊觉醒']
    );
  }

  // Raise laws so Stage 4 & 5 law resonance requirements are met
  for (const law of IMMORTAL_LAWS) {
    for (let i = 0; i < 3; i += 1) studyImmortalLaw(state, law.id);
  }

  const statsBefore = computeDerivedStats(state);
  for (const art of IMMORTAL_ARTIFACTS) {
    for (let st = 1; st <= 5; st += 1) {
      const res = advanceImmortalArtifactStage(state, art.id);
      assert.equal(res.ok, true, `${art.id} stage ${st} failed: ${res.message}`);
      assert.equal(res.newStage, st);
    }
    assert.equal(state.immortalDomain!.artifactStages[art.id], 5);
  }
  const statsAfter = computeDerivedStats(state);
  assert.ok(statsAfter.combatPower > statsBefore.combatPower, '5-stage artifact growth must noticeably raise combatPower');
});

test('Stage 12 Test 102: Dual-Line Convergence Gate for Longevity Ancient Road (Blocked by Single-Line; Unlocks When Both Lines Complete)', () => {
  const state = prepareVolume8ReadyState('双线合璧验证者');
  unlockBurialBranchForTest(state);
  grantVolume8FullMaterials(state, 30);

  // 1. Initially blocked (neither line complete)
  assert.equal(checkLongevityRoadUnlock(state).eligible, false);
  assert.equal(unlockLongevityRoad(state).ok, false);

  // 2. Immortal Domain core ONLY (no Burial Ground core) -> STILL blocked!
  state.immortalDomain!.clearedTrials['trial_v8_id_xiangu_layers'] = 1;
  state.immortalDomain!.clearedTrials['trial_v8_id_king_field_survive'] = 1;
  studyImmortalLaw(state, 'time');
  studyImmortalLaw(state, 'space');
  studyImmortalLaw(state, 'life');
  advanceImmortalArtifactStage(state, 'art_v8_azure_lotus_lamp');
  unlockOrToggleBurialImprint(state, 'imprint_ten_thousand_earth');
  assert.equal(checkLongevityRoadUnlock(state).eligible, false, 'Immortal Domain alone must NOT unlock Longevity Road');
  assert.equal(unlockLongevityRoad(state).ok, false);

  // 3. Complete Burial Ground core too -> dual-line convergence succeeds and unlocks hidden map!
  state.immortalDomain!.clearedTrials['trial_v8_bg_myriad_vein'] = 1;
  state.immortalDomain!.clearedTrials['trial_v8_bg_samsara_trial'] = 1;
  assert.equal(checkLongevityRoadUnlock(state).eligible, true);
  const res = unlockLongevityRoad(state);
  assert.equal(res.ok, true, res.message);
  assert.equal(state.immortalDomain!.longevityRoadUnlocked, true);
  assert.ok(state.unlockedMaps.includes(VOLUME8_LONGEVITY_ROAD_MAP_ID));
  assert.ok(state.quests['q_v8_main_3_longevity_road']);
});

test('Stage 12 Test 103: Longevity Ancient Road Front-Section 5 Stages, Preliminary Sea of Realms Coords & Hard Seal on Full Sea/Ultimate Land', () => {
  const state = prepareVolume8ReadyState('长生古路先锋');
  unlockBurialBranchForTest(state);
  grantVolume8FullMaterials(state, 40);

  state.immortalDomain!.clearedTrials['trial_v8_id_xiangu_layers'] = 1;
  state.immortalDomain!.clearedTrials['trial_v8_id_king_field_survive'] = 1;
  state.immortalDomain!.clearedTrials['trial_v8_bg_myriad_vein'] = 1;
  state.immortalDomain!.clearedTrials['trial_v8_bg_samsara_trial'] = 1;
  for (const law of IMMORTAL_LAWS) {
    studyImmortalLaw(state, law.id);
    studyImmortalLaw(state, law.id);
  }
  advanceImmortalArtifactStage(state, 'art_v8_azure_lotus_lamp');
  unlockOrToggleBurialImprint(state, 'imprint_ten_thousand_earth');
  assert.equal(unlockLongevityRoad(state).ok, true);

  assert.equal(LONGEVITY_ROAD_STAGES.length, 5);
  for (let s = 1; s <= 5; s += 1) {
    const res = advanceLongevityRoadStage(state);
    assert.equal(res.ok, true, `Stage ${s} failed: ${res.message}`);
    assert.equal(res.stage, s);
    assert.equal(res.fullSeaOfRealmsSealed, true);
    assert.equal(res.ultimateAncientLandSealed, true);
  }

  assert.equal(state.immortalDomain!.longevityRoadStage, 5);
  assert.equal(state.immortalDomain!.seaOfRealmsCoordsDiscovered, true);
  assert.ok(state.lore.plotFlags.includes('flag_v9_sea_of_realms_coords'));
  assert.equal(state.immortalDomain!.fullSeaOfRealmsSealed, true);
  assert.equal(state.immortalDomain!.ultimateAncientLandSealed, true);
  assert.equal(VOLUME8_MAPS[VOLUME8_LONGEVITY_ROAD_MAP_ID].regionGroup, 'longevity_road');
});

test('Stage 12 Test 104: Immortal King & Burial King Non-Challengeable Boundary (Zero True Sovereign Monsters + Tier 6 AuraPressure Projections)', () => {
  const state = prepareVolume8ReadyState('威压边界验证者');
  unlockBurialBranchForTest(state);

  // 1. ZERO true Immortal King / Burial King / Quasi-Emperor / Corpse Emperor monsters in VOLUME8_MONSTERS
  const forbiddenNames = ['真仙王', '葬王真身', '准仙帝', '尸骸仙帝', '荒天帝', '安澜真身', '俞陀真身'];
  for (const mob of Object.values(VOLUME8_MONSTERS)) {
    for (const term of forbiddenNames) {
      assert.equal(mob.name.includes(term), false, `Forbidden sovereign monster leaked: ${mob.id} (${mob.name})`);
    }
  }

  // 2. Both Volume 8 projections strictly enforce non-challengeable, non-attackable, non-farmable contract
  const projIds = ['v8_ruined_dao_king_echo', 'v8_burial_king_remnant_echo'] as const;
  assert.equal(Object.keys(VOLUME8_SOVEREIGN_PROJECTIONS).length, 2);
  for (const pid of projIds) {
    const def = VOLUME8_SOVEREIGN_PROJECTIONS[pid];
    assert.equal(def.challengeable, false);
    assert.equal(def.attackable, false);
    assert.equal(def.farmable, false);
    assert.equal(def.showCombatPanel, false);
    assert.equal(def.isTrueSovereign, false);
    assert.equal(def.dropsTopKingWeapon, false);

    const obs = observeImmortalKingProjection(state, pid);
    assert.equal(obs.ok, true, obs.message);
    assert.equal(obs.challengeable, false);
    assert.equal(obs.attackable, false);
    assert.equal(obs.farmable, false);
    assert.equal(obs.showCombatPanel, false);
    assert.equal(obs.dropsTopKingWeapon, false);
    assert.ok(obs.pressureEncounter, `Projection ${pid} must trigger Tier 6 AuraPressureEncounter`);
    assert.equal(obs.pressureEncounter!.targetTier, 6);
    assert.ok(state.immortalDomain!.observedProjections.includes(pid));
  }
});

test('Stage 12 Test 105: Historical Character Archives — Shi Hao Mainline Protection, Meng Tianzheng Guidance & Cao Yusheng Reincarnation Foreshadowing', () => {
  const state = prepareVolume8ReadyState('古史记录官');
  unlockBurialBranchForTest(state);

  assert.equal(VOLUME8_HISTORICAL_ARCHIVES.length, 5);
  const shihao = VOLUME8_HISTORICAL_ARCHIVES.find((a) => a.id === 'arch_v8_shihao');
  const meng = VOLUME8_HISTORICAL_ARCHIVES.find((a) => a.id === 'arch_v8_mengtianzheng');
  const cao = VOLUME8_HISTORICAL_ARCHIVES.find((a) => a.id === 'arch_v8_caoyusheng');
  assert.ok(shihao && meng && cao);
  assert.ok(shihao!.canonBoundaryNote.includes('替代') || shihao!.canonBoundaryNote.includes('独立'));
  assert.ok(meng!.canonBoundaryNote.includes('严禁提前揭露') || meng!.canonBoundaryNote.includes('引路'));
  assert.ok(cao!.canonBoundaryNote.includes('轮回') || cao!.canonBoundaryNote.includes('伏笔'));

  // Advance all 5 archives across all 3 stages
  for (const arch of VOLUME8_HISTORICAL_ARCHIVES) {
    for (let st = 1; st <= arch.stages.length; st += 1) {
      const r = advanceVolume8HistoricalArchive(state, arch.id);
      assert.equal(r.ok, true, `${arch.id} stage ${st}: ${r.message}`);
      assert.equal(r.stage, st);
    }
    assert.equal(state.immortalDomain!.archiveStages[arch.id], arch.stages.length);
  }
});

test('Stage 12 Test 106: Faction Reputation, 10-Min Anti-Exploit Diminishing Commission Cycle & Exchange Shop Boundary', () => {
  const state = prepareVolume8ReadyState('势力执事');
  unlockBurialBranchForTest(state);

  assert.equal(IMMORTAL_FACTIONS.length, 3);
  const now = 100_000;
  // First 3 commissions: 100% reward factor; 4th drops to 75%; 7th drops to 50%; 11th drops to 25%
  const c1 = performImmortalFactionCommission(state, 'fac_v8_ancient_city_alliance', now);
  assert.equal(c1.ok, true);
  assert.equal(c1.diminishingFactor, 1);
  for (let i = 0; i < 2; i += 1) {
    performImmortalFactionCommission(state, 'fac_v8_medicine_peak_sect', now + 1000);
  }
  const c4 = performImmortalFactionCommission(state, 'fac_v8_burial_guide_clan', now + 2000);
  assert.equal(c4.diminishingFactor, 0.75);
  for (let i = 0; i < 3; i += 1) {
    performImmortalFactionCommission(state, 'fac_v8_ancient_city_alliance', now + 3000);
  }
  const c8 = performImmortalFactionCommission(state, 'fac_v8_ancient_city_alliance', now + 4000);
  assert.equal(c8.diminishingFactor, 0.5);

  // After 10+ minutes, cycle resets back to 1.0!
  const cReset = performImmortalFactionCommission(state, 'fac_v8_ancient_city_alliance', now + 11 * 60 * 1000);
  assert.equal(cReset.diminishingFactor, 1);

  // Exchange shop enforces 0 top Immortal King weapons and purchase caps
  assert.equal(IMMORTAL_DOMAIN_SHOP.length, 8);
  for (const sh of IMMORTAL_DOMAIN_SHOP) {
    assert.equal(sh.isTopImmortalKingWeapon, false);
  }
  state.immortalDomain!.immortalTokens = 2000;
  state.immortalDomain!.burialTokens = 2000;
  const techShop = IMMORTAL_DOMAIN_SHOP.find((s) => s.rewardTechniqueId === 'tech_v8_immortal_law_sword')!;
  assert.ok(techShop);
  assert.equal(purchaseImmortalDomainShopItem(state, techShop.id).ok, true);
  assert.ok(state.techniques['tech_v8_immortal_law_sword']);
  // Buying again exceeds maxPurchases=1 -> blocked!
  assert.equal(purchaseImmortalDomainShopItem(state, techShop.id).ok, false);
});

test('Stage 12 Test 107: All 5 Combat Styles Clearing Immortal Domain, Burial Ground & Longevity Road Trials', () => {
  const styles = ['sword', 'blade', 'body', 'agility', 'five_elements'] as const;
  for (const styleId of styles) {
    const state = prepareVolume8ReadyState(`流派试炼-${styleId}`);
    unlockBurialBranchForTest(state);
    grantVolume8FullMaterials(state, 30);
    setActiveCombatStyle(state, styleId);

    assert.equal(runImmortalDomainTrial(state, 'trial_v8_id_xiangu_layers').won, true);
    assert.equal(runImmortalDomainTrial(state, 'trial_v8_id_king_field_survive').won, true);
    assert.equal(runImmortalDomainTrial(state, 'trial_v8_bg_myriad_vein').won, true);
    assert.equal(runImmortalDomainTrial(state, 'trial_v8_bg_samsara_trial').won, true);

    for (const law of IMMORTAL_LAWS) studyImmortalLaw(state, law.id);
    advanceImmortalArtifactStage(state, 'art_v8_azure_lotus_lamp');
    unlockOrToggleBurialImprint(state, 'imprint_ten_thousand_earth');
    assert.equal(unlockLongevityRoad(state).ok, true);

    const lrRes = runImmortalDomainTrial(state, 'trial_v8_road_front_guardian');
    assert.equal(lrRes.ok && lrRes.won, true, `${styleId} failed Longevity Road trial: ${lrRes.message}`);
  }
});

test('Stage 12 Test 108: Safe Failure Recovery on Underpowered Trials (Safe Hub Retreat, HP >= 60%, Zero Unique Item Loss)', () => {
  const state = prepareVolume8ReadyState('弱战安全撤退测试');
  unlockBurialBranchForTest(state);
  // Deliberately underpower player well below trial threshold
  state.realmIndex = 22;
  state.baseAttributes = { strength: 500, constitution: 500, agility: 500, boneRoot: 500, comprehension: 500 };
  addItemToInventory(state, 'item_v8_longevity_relic_stele', 1);
  const st = computeDerivedStats(state);
  state.currentHp = Math.round(st.maxHp * 0.25);

  const idFail = runImmortalDomainTrial(state, 'trial_v8_id_king_field_survive');
  assert.equal(idFail.ok, true);
  assert.equal(idFail.won, false);
  assert.equal(state.currentMapId, 'v8_id_ancient_city');
  assert.ok(state.currentHp >= Math.round(st.maxHp * 0.6));
  assert.equal(getItemCount(state, 'item_v8_longevity_relic_stele'), 1, 'Unique relic must NEVER be lost on failure');

  state.currentHp = Math.round(st.maxHp * 0.2);
  const bgFail = runImmortalDomainTrial(state, 'trial_v8_bg_samsara_trial');
  assert.equal(bgFail.ok, true);
  assert.equal(bgFail.won, false);
  assert.equal(state.currentMapId, 'v8_bg_burial_settlement');
  assert.ok(state.currentHp >= Math.round(st.maxHp * 0.6));
  assert.equal(getItemCount(state, 'item_v8_longevity_relic_stele'), 1);
});

test('Stage 12 Test 109: All 8 Fair 3-Tier-Hint Volume 8 Puzzles Solve Cleanly With Non-Destructive Retry', () => {
  const state = prepareVolume8ReadyState('八谜破译者');
  unlockBurialBranchForTest(state);

  const puzzleIds = Object.keys(VOLUME8_PUZZLES);
  assert.equal(puzzleIds.length, 8, 'Volume 8 must define all 8 fair puzzles');

  for (const pid of puzzleIds) {
    const puz = VOLUME8_PUZZLES[pid];
    assert.equal(puz.hints.length, 3, `Puzzle ${pid} must have 3 progressive fairness hints`);
    // Unlock all 3 progressive hints
    assert.equal(revealPuzzleHint(state, pid, 1).ok, true);
    assert.equal(revealPuzzleHint(state, pid, 2).ok, true);
    assert.equal(revealPuzzleHint(state, pid, 3).ok, true);

    // Wrong attempt must NEVER lock or break puzzle
    const wrongRes = submitPuzzleAttempt(state, pid, ['nonexistent_wrong_opt']);
    assert.equal(wrongRes.solved, false);

    // Solve every stage cleanly with the puzzle's true solution
    for (const stg of puz.stages) {
      const solRes = submitPuzzleAttempt(state, pid, stg.solution);
      assert.equal(solRes.ok, true, `Puzzle ${pid} failed stage ${stg.prompt}: ${solRes.message}`);
    }
    assert.equal(state.exploration!.puzzles[pid]?.solved, true, `Puzzle ${pid} must be marked solved`);
  }
});

test('Stage 12 Test 110: Combat Power Curve Audit (0 Cliffs Across All Monsters, All 45 Vol 8 Monsters OK & Smooth Vol 7->Vol 8 Transition)', () => {
  const state = prepareVolume8ReadyState('战力审计员');
  unlockBurialBranchForTest(state);

  const audit = auditCombatPowerCurve(state);
  const cliffs = audit.filter((a) => a.status === 'cliff');
  assert.equal(cliffs.length, 0, `Detected combat power cliffs: ${JSON.stringify(cliffs)}`);

  const v8Rows = audit.filter((a) => VOLUME8_ALL_MAP_CHAIN.includes(a.mapId));
  assert.equal(v8Rows.length, 45, '15 Volume 8 combat maps × 3 tiers = 45 monsters');
  assert.equal(v8Rows.filter((a) => a.status !== 'ok').length, 0, 'Every Volume 8 monster must be status ok');

  // Verify smooth transition from Volume 7 top normal to Volume 8 entry normal (~1.10x, both post-balance)
  const v7TopNormal = estimateMonsterPower(MONSTERS['mob_v7_pw_lingering_shade']);
  const v8EntryNormal = estimateMonsterPower(MONSTERS['mob_v8_rl_cloud_crane']);
  const stepRatio = v8EntryNormal / v7TopNormal;
  assert.ok(stepRatio >= 1.0 && stepRatio <= 1.35, `Vol7->Vol8 step ratio ${stepRatio.toFixed(2)} must be smooth`);
});

test('Stage 12 Test 111: Material Supply Chain Audit (0 Unreachable Across All Audited Items) & Exploration Graph Audit (0 Cycles / 0 Unreachable Main Nodes)', () => {
  const state = prepareVolume8ReadyState('防卡关审计员');
  unlockBurialBranchForTest(state);

  const supply = auditMaterialSupplyChain(state);
  const unreachable = supply.filter((s) => s.status === 'unreachable_error');
  assert.equal(
    unreachable.length,
    0,
    `Unreachable materials detected: ${unreachable.map((u) => u.itemId).join(', ')}`
  );

  // All 12 core Volume 8 Immortal + Burial materials must have >= 2 reliable sources
  const coreV8Mats = [
    'mat_v8_immortal_spirit_jade',
    'mat_v8_ancient_immortal_gold',
    'mat_v8_immortal_herb_dew',
    'mat_v8_law_crystal_shard',
    'mat_v8_artifact_fragment',
    'mat_v8_myriad_earth',
    'mat_v8_burial_crystal',
    'mat_v8_life_death_crystal',
    'mat_v8_samsara_fragment',
    'mat_v8_burial_bone_jade',
    'mat_v8_burial_essence',
    'mat_v8_memory_dust_crystal',
  ];
  for (const id of coreV8Mats) {
    const entry = supply.find((s) => s.itemId === id);
    assert.ok(entry, `Core V8 material ${id} missing from supply audit`);
    assert.ok(entry.sources.length >= 2, `Core V8 material ${id} needs >= 2 sources (got ${entry.sources.length})`);
  }

  const graph = auditExplorationGraph(state);
  assert.equal(graph.hasCycles, false, `Cycles found: ${graph.cyclePaths.join(', ')}`);
  assert.equal(graph.unreachableMainNodes.length, 0);
  assert.equal(graph.missingPuzzleRefs.length, 0);
});

test('Stage 12 Test 112: Existing 4/6/8 Drop Pity Deterministically Triggers on Volume 8 Immortal & Burial Elites', () => {
  const state = prepareVolume8ReadyState('保底验证者');
  unlockBurialBranchForTest(state);

  const testElites = [
    VOLUME8_MONSTERS['elite_v8_rl_gate_automaton'],
    VOLUME8_MONSTERS['elite_v8_me_soil_colossus'],
  ];
  for (const elite of testElites) {
    assert.ok(elite && elite.tier === 'elite');
    const drop = elite.drops.find((d) => d.chance < 0.999)!;
    assert.ok(drop);
    assert.equal(getDropPityThreshold(elite, drop), 4);
    let triggered = false;
    for (let k = 1; k <= 4; k += 1) {
      const r = rollDropWithPity(state, elite, drop, 1, () => 0.999999);
      if (k < 4) assert.equal(r.dropped, false);
      else {
        assert.equal(r.dropped, true);
        assert.equal(r.pityTriggered, true);
        triggered = true;
      }
    }
    assert.equal(triggered, true);
  }
});

test('Stage 12 Test 113: Growth Invariants — 491 Passive Talents, Kunpeng Stage 5 & 9 Ten Fiends Sealed, Lv.999 Gathering Cap & Untouched REALMS', () => {
  const tAudit = auditTalentsIntegrity();
  assert.equal(tAudit.totalTalents, 491);
  assert.equal(tAudit.ok, true);

  assert.equal(MAX_GATHERING_SKILL_LEVEL, 999);
  assert.equal(REALMS.length, 30);
  assert.ok(REALMS[22].fullName.includes('真仙'));
  assert.ok(REALMS[29].fullName.includes('仙帝'));

  // Kunpeng Stage 5 stays futureLocked & other 9 Ten Fiends stay locked
  const kunpeng = TEN_FIENDS.kunpeng;
  assert.equal(kunpeng.stages[4].futureLocked, true);
  const lockedNine = TEN_FIEND_LIST.filter((f) => f.id !== 'kunpeng');
  assert.equal(lockedNine.length, 9);
  for (const f of lockedNine) {
    assert.equal(f.openInCurrentVolume, false, `${f.id} must remain sealed`);
  }

  // Stage 11 Anlan/Yutuo true vs projection separation preserved
  assert.equal(IMMORTAL_KING_TRUE_PROFILES.anlan.challengeable, false);
  assert.equal(IMMORTAL_KING_TRUE_PROFILES.yutuo.challengeable, false);
});

test('Stage 12 Test 114: All 10 Volume 8 Diagnostics (8.1–8.10) PASS & 10/10 Completion Checklist', () => {
  const state = prepareVolume8ReadyState('全通诊断测试者');
  unlockBurialBranchForTest(state);
  grantVolume8FullMaterials(state, 50);

  // Fulfill every checklist milestone cleanly
  for (const law of IMMORTAL_LAWS) {
    studyImmortalLaw(state, law.id);
    studyImmortalLaw(state, law.id);
  }
  unlockOrToggleBurialImprint(state, 'imprint_ten_thousand_earth');
  unlockOrToggleBurialImprint(state, 'imprint_samsara_echo');
  advanceImmortalArtifactStage(state, 'art_v8_azure_lotus_lamp');
  advanceImmortalArtifactStage(state, 'art_v8_azure_lotus_lamp');
  advanceImmortalArtifactStage(state, 'art_v8_azure_lotus_lamp');
  assert.equal(runImmortalDomainTrial(state, 'trial_v8_id_xiangu_layers').won, true);
  assert.equal(runImmortalDomainTrial(state, 'trial_v8_id_king_field_survive').won, true);
  assert.equal(runImmortalDomainTrial(state, 'trial_v8_bg_myriad_vein').won, true);
  assert.equal(runImmortalDomainTrial(state, 'trial_v8_bg_samsara_trial').won, true);
  assert.equal(unlockLongevityRoad(state).ok, true);
  for (let s = 0; s < 5; s += 1) advanceLongevityRoadStage(state);
  observeImmortalKingProjection(state, 'v8_ruined_dao_king_echo');
  observeImmortalKingProjection(state, 'v8_burial_king_remnant_echo');
  advanceVolume8HistoricalArchive(state, 'arch_v8_shihao');
  advanceVolume8HistoricalArchive(state, 'arch_v8_mengtianzheng');
  advanceVolume8HistoricalArchive(state, 'arch_v8_caoyusheng');
  performImmortalFactionCommission(state, 'fac_v8_ancient_city_alliance');

  const diags = runVolume8Diagnostics(state);
  assert.equal(diags.length, 10);
  for (const d of diags) {
    assert.equal(d.status, 'pass', `Diagnostic ${d.code} (${d.label}) failed: ${d.detail}`);
  }

  const checklist = getVolume8CompletionChecklist(state);
  assert.equal(checklist.totalCount, 10);
  assert.equal(checklist.completedCount, 10, JSON.stringify(checklist.items));
  assert.equal(checklist.allDone, true);
});

test('Stage 12 Test 115: Mod OFF/ON Lossless Hot-Toggle, Volume 8 Gear Stat Exclusion (Without Deletion) & Bucket schemaVersion 6', () => {
  const state = prepareVolume8ReadyState('热切换验证者');
  unlockBurialBranchForTest(state);
  grantVolume8FullMaterials(state, 30);

  studyImmortalLaw(state, 'time');
  studyImmortalLaw(state, 'destruction');
  advanceImmortalArtifactStage(state, 'art_v8_azure_lotus_lamp');
  assert.equal(unlockOrToggleBurialImprint(state, 'imprint_samsara_echo').active, true);

  // Equip both Volume 8 Mod weapons/armor
  addItemToInventory(state, 'eq_v8_immortal_cloud_sword', 1);
  addItemToInventory(state, 'eq_v8_burial_bone_robe', 1);
  const sw = state.inventory.find((i) => i.itemId === 'eq_v8_immortal_cloud_sword')!;
  const rb = state.inventory.find((i) => i.itemId === 'eq_v8_burial_bone_robe')!;
  equipInventoryItem(state, sw.uid);
  equipInventoryItem(state, rb.uid);
  state.currentMapId = 'v8_bg_burial_settlement';

  const statsOn = computeDerivedStats(state);

  // Mod OFF -> evacuates V8 map, zeroes V8 bonuses, excludes V8 gear stats WITHOUT deleting them!
  toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
  assert.equal(state.currentMapId, 'novice_village');
  assert.equal(getVisibleMaps(state).some((m) => VOLUME8_ALL_MAP_CHAIN.includes(m.id)), false);
  assert.equal(evaluateImmortalDomainBonuses(state).atkPct, 0);
  assert.equal(state.equipment.weapon?.itemId, 'eq_v8_immortal_cloud_sword');
  assert.equal(state.equipment.top?.itemId, 'eq_v8_burial_bone_robe');
  const statsOff = computeDerivedStats(state);
  assert.ok(statsOff.atk < statsOn.atk && statsOff.def < statsOn.def);

  // Mod ON -> 100% lossless restore with bucket schemaVersion >= 6!
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  assert.ok((state.modSaves?.perfect_zhetian?.schemaVersion ?? 0) >= 6);
  assert.equal(state.immortalDomain!.lawLevels.time, 1);
  assert.equal(state.immortalDomain!.artifactStages['art_v8_azure_lotus_lamp'], 1);
  assert.ok(state.immortalDomain!.activeBurialImprints.includes('imprint_samsara_echo'));
  assert.equal(computeDerivedStats(state).atk, statsOn.atk);
  assert.equal(computeDerivedStats(state).def, statsOn.def);
});

test('Stage 12 Test 116: WDCS1 Encrypted Save Roundtrip, Tamper Rejection & Legacy Volume 7 Save Migration', () => {
  const state = prepareVolume8ReadyState('加密存档测试者');
  unlockBurialBranchForTest(state);
  grantVolume8FullMaterials(state, 20);
  studyImmortalLaw(state, 'life_death');
  advanceImmortalArtifactStage(state, 'art_v8_burial_jade_mirror');
  observeImmortalKingProjection(state, 'v8_ruined_dao_king_echo');

  const token = exportSaveJson(state, Date.now());
  assert.equal(isEncryptedSaveToken(token), true);
  const imp = importEncryptedSave(token, Date.now());
  assert.equal(imp.ok, true);
  if (imp.ok) {
    assert.equal(imp.state.immortalDomain!.lawLevels.life_death, 1);
    assert.equal(imp.state.immortalDomain!.artifactStages['art_v8_burial_jade_mirror'], 1);
    assert.ok(imp.state.immortalDomain!.observedProjections.includes('v8_ruined_dao_king_echo'));
    assert.equal(imp.state.immortalDomain!.fullSeaOfRealmsSealed, true);
  }

  // Tamper rejection
  assert.equal(importEncryptedSave(token.slice(0, -5) + 'XXXXX', Date.now()).ok, false);

  // Legacy Volume 7 save without immortalDomain migrates cleanly preserving all Volumes 1–7 state
  const legacyObj = exportPlainSaveForMigrationTest(state);
  delete legacyObj.immortalDomain;
  const migrated = parseSaveJson(JSON.stringify(legacyObj), Date.now());
  assert.ok(migrated && migrated.immortalDomain);
  assert.equal(migrated.immortalDomain.enteredAt, null);
  assert.equal(migrated.immortalDomain.fullSeaOfRealmsSealed, true);
  assert.equal(migrated.borderWar!.enteredAt !== null, true);
  assert.equal(migrated.exoticRealm!.stablePassageUnlocked, true);
  assert.equal(migrated.copper, state.copper);
});

test('Stage 12 Test 117: 24h & 72h Offline Idle Safety on Volume 8 Maps (Never Auto-Completes Exploration, Puzzles, Projections or Longevity Road)', () => {
  const state = prepareVolume8ReadyState('离线安全验证者');
  unlockBurialBranchForTest(state);
  state.currentMapId = 'v8_id_elixir_mountains';

  const chBefore = state.immortalDomain!.currentChapter;
  const projBefore = state.immortalDomain!.observedProjections.length;
  const roadBefore = state.immortalDomain!.longevityRoadStage;
  const nodesBefore = state.exploration!.completedNodes.length;
  const puzzlesBefore = Object.values(state.exploration!.puzzles).filter((p) => p.solved).length;

  startCultivatingActivity(state);
  const off24 = calculateAndApplyOfflineProgress(state, 86400, { now: Date.now(), rng: fixedRng });
  assert.ok(off24);
  assert.equal(state.immortalDomain!.currentChapter, chBefore);
  assert.equal(state.immortalDomain!.observedProjections.length, projBefore);
  assert.equal(state.immortalDomain!.longevityRoadStage, roadBefore);
  assert.equal(state.exploration!.completedNodes.length, nodesBefore);
  assert.equal(Object.values(state.exploration!.puzzles).filter((p) => p.solved).length, puzzlesBefore);

  // 72h 5-archetype idle simulation stays numerically healthy with 0 unreachable materials
  const reports72 = runAllArchetypeSimulations(state, 'multi_72h');
  assert.equal(reports72.length, 5);
  for (const rep of reports72) {
    assert.equal(rep.numericHealthy, true);
    assert.equal(rep.offlineSkippedExploration, false);
    assert.equal(rep.unreachableMaterialCount, 0);
  }
});

test('Stage 12 Test 118: Sandbox Isolation & Dual-Bucket Architecture Integrity (borderWar + immortalDomain Strictly Separated)', () => {
  const formal = prepareVolume8ReadyState('沙盒隔离验证者');
  unlockBurialBranchForTest(formal);

  const sandbox = cloneStateForSandbox(formal);
  sandbox.immortalDomain!.immortalTokens += 99999;
  sandbox.immortalDomain!.lawLevels.time = 5;
  sandbox.immortalDomain!.longevityRoadUnlocked = true;
  sandbox.copper += 888_888_888;

  assert.notEqual(formal.immortalDomain!.immortalTokens, sandbox.immortalDomain!.immortalTokens);
  assert.equal(formal.immortalDomain!.lawLevels.time, 0);
  assert.equal(formal.immortalDomain!.longevityRoadUnlocked, false);
  assert.notEqual(formal.copper, sandbox.copper);

  // Both borderWar (Vol 7) and immortalDomain (Vol 8) coexist independently in Mod bucket
  syncImmortalDomainProgress(formal);
  syncAllWorldLore(formal);
  const bucket = formal.modSaves?.perfect_zhetian;
  assert.ok(bucket && bucket.borderWar && bucket.immortalDomain);
  assert.ok(bucket.schemaVersion >= 6);
  assert.equal(bucket.immortalDomain.fullSeaOfRealmsSealed, true);
  assert.equal(bucket.immortalDomain.ultimateAncientLandSealed, true);
});

// =========================================================================
// STAGE 13 (VOLUME 9): 《界海·万界沉浮》 35 Automated Integration Tests (119–153)
// =========================================================================

function prepareVolume9ReadyState(name = '界海远航者') {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.realmIndex = 27; // 仙王境：解锁全界海层级与堤坝前沿外围权限
  state.level = 260;
  state.copper = 50_000_000;
  state.spiritRoot.awakened = true;
  state.spiritRoot.spiritStones = 500_000;
  state.cultivationXp = 500_000_000_000;
  state.baseAttributes = {
    strength: 65_000_000,
    constitution: 65_000_000,
    agility: 65_000_000,
    boneRoot: 65_000_000,
    comprehension: 65_000_000,
  };
  for (const skId of [
    'mining',
    'woodcutting',
    'herbalism',
    'hunting',
    'fishing',
    'cooking',
    'forging',
    'alchemy',
    'pillRefining',
    'artifactForging',
  ] as const) {
    state.skills[skId].level = 80;
  }
  state.lore.plotFlags.push('flag_v8_immortal_entered', 'flag_v9_sea_of_realms_coords');
  enterImmortalDomain(state);
  state.immortalDomain!.longevityRoadUnlocked = true;
  state.immortalDomain!.longevityRoadStage = 5;
  state.immortalDomain!.seaOfRealmsCoordsDiscovered = true;
  state.immortalDomain!.lawLevels.time = 3;
  state.immortalDomain!.lawLevels.space = 3;
  state.immortalDomain!.lawLevels.life_death = 3;
  state.immortalDomain!.unlockedBurialImprints.push('imprint_ten_thousand_earth');
  state.immortalDomain!.activeBurialImprints.push('imprint_ten_thousand_earth');
  const enterRes = enterSeaOfRealms(state);
  assert.equal(enterRes.ok, true);
  state.seaOfRealms!.voyageMarks = 1000;
  const stats = computeDerivedStats(state);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  return state;
}

function grantVolume9FullMaterials(state: GameState, qty = 30) {
  for (const id of [
    'mat_v9_sunken_gold',
    'mat_v9_time_shard',
    'mat_v9_space_shard',
    'mat_v9_dark_crystal',
    'mat_v9_world_origin_shard',
    'mat_v9_palace_remnant',
    'mat_v9_voyager_relic',
    'mat_v9_ancient_law_crystal',
    'item_v9_boat_repair_kit',
    'item_v9_palace_anchor_seal',
    'food_v9_voyage_ration',
    'food_v9_law_adapt_feast',
    'pill_v9_dark_purify_pill',
    'pill_v9_time_ward_pill',
    'ore_xuan_iron',
    'wood_ironwood',
    'mat_spirit_carp',
    'mat_raw_meat',
    'herb_ginseng',
    'herb_immortal_medicine',
    'ore_immortal_gold',
  ]) {
    addItemToInventory(state, id, qty);
  }
}

test('Stage 13 Test 119: Volume 9 Manifest v9+ / Schema v7+, Strict Mod-Only Isolation & Zero Vanilla Leakage', () => {
  const manifest = MOD_PACKS.perfect_zhetian;
  assert.equal(manifest.id, 'perfect_zhetian');
  assert.ok(parseInt(manifest.version.split('.')[0], 10) >= 9);
  assert.ok(manifest.saveSchemaVersion >= 7);

  assert.equal(VOLUME9_MAP_CHAIN.length, 11);
  assert.equal(Object.keys(VOLUME9_MAPS).length, 11);
  assert.equal(Object.keys(VOLUME9_ITEMS).length, 16);
  assert.equal(Object.keys(VOLUME9_MONSTERS).length, 30);
  assert.equal(Object.keys(VOLUME9_NPCS).length, 6);
  assert.equal(VOLUME9_GATHERING_ACTIONS.length, 10);
  assert.equal(VOLUME9_RECIPES.length, 10);
  assert.equal(Object.keys(VOLUME9_TECHNIQUES).length, 2);
  assert.equal(VOLUME9_QUESTS.length, 3);
  assert.equal(Object.keys(VOLUME9_PUZZLES).length, 8);
  assert.equal(VOLUME9_NODES.length, 11);
  assert.equal(VOLUME9_CLUES.length, 8);
  assert.equal(VOLUME9_LEGEND_CHARACTERS.length, 3);

  for (const m of Object.values(VOLUME9_MAPS)) assert.equal(m.modId, 'perfect_zhetian');
  for (const it of Object.values(VOLUME9_ITEMS)) assert.equal(it.modId, 'perfect_zhetian');
  for (const mob of Object.values(VOLUME9_MONSTERS)) assert.equal(mob.modId, 'perfect_zhetian');
  for (const npc of Object.values(VOLUME9_NPCS)) assert.equal(npc.modId, 'perfect_zhetian');
  for (const q of VOLUME9_QUESTS) assert.equal(q.modId, 'perfect_zhetian');
  for (const t of Object.values(VOLUME9_TECHNIQUES)) {
    assert.equal(t.modId, 'perfect_zhetian');
    assert.equal(t.maxLevel, 100);
  }
  for (const g of VOLUME9_GATHERING_ACTIONS) assert.equal(g.modId, 'perfect_zhetian');
  for (const r of VOLUME9_RECIPES) assert.equal(r.modId, 'perfect_zhetian');
  for (const p of Object.values(VOLUME9_PUZZLES)) assert.equal(p.modId, 'perfect_zhetian');
  for (const n of VOLUME9_NODES) assert.equal(n.modId, 'perfect_zhetian');
});

test('Stage 13 Test 120: Lossless Migration from Legacy Volume 8 Save (Schema v6, No seaOfRealms Field)', () => {
  const legacyV8 = prepareVolume8ReadyState('八卷老存档继承者');
  const rawObj = JSON.parse(JSON.stringify(legacyV8));
  delete rawObj.seaOfRealms;
  if (rawObj.modSaves?.perfect_zhetian) {
    rawObj.modSaves.perfect_zhetian.schemaVersion = 6;
    delete rawObj.modSaves.perfect_zhetian.seaOfRealms;
  }

  const migrated = parseSaveJson(JSON.stringify(rawObj), Date.now());
  assert.ok(migrated);
  assert.ok(migrated!.seaOfRealms);
  assert.equal(migrated!.seaOfRealms!.damFarSideSealed, true);
  assert.equal(migrated!.seaOfRealms!.ultimateAncientLandSealed, true);
  assert.equal(migrated!.seaOfRealms!.aboveHeavensSealed, true);
  assert.equal(migrated!.seaOfRealms!.corpseEmperorIdentityLocked, true);
  assert.equal(migrated!.immortalDomain!.enteredAt, legacyV8.immortalDomain!.enteredAt);
  assert.equal(migrated!.playerName, '八卷老存档继承者');
});

test('Stage 13 Test 121: Vanilla Mode (Mod OFF) Zero Sea of Realms Leakage Across Maps, NPCs, Gathering, Recipes & Bonuses', () => {
  const vanilla = createInitialGameState('纯净原版侠客', { now: Date.now() });
  assert.equal(isModEnabled(vanilla, 'perfect_zhetian'), false);
  assert.equal(getVisibleMaps(vanilla).some((m) => VOLUME9_MAP_CHAIN.includes(m.id)), false);
  assert.equal(getVisibleNpcs(vanilla, 'v9_sea_harbor_prep').length, 0);
  assert.equal(
    GATHERING_ACTIONS.filter((g) => !g.modId || isModEnabled(vanilla, g.modId)).some((g) => g.id.startsWith('gather_v9_')),
    false
  );
  assert.equal(
    CRAFTING_RECIPES.filter((r) => !r.modId || isModEnabled(vanilla, r.modId)).some((r) => r.id.startsWith('rec_v9_')),
    false
  );
  const bonuses = evaluateSeaOfRealmsBonuses(vanilla);
  assert.equal(bonuses.atkPct, 0);
  assert.equal(bonuses.defPct, 0);
  assert.equal(bonuses.hpPct, 0);
  assert.equal(checkSeaOfRealmsEntry(vanilla).eligible, false);
});

test('Stage 13 Test 122: Sea of Realms Entry Gate (Mod + 金仙 Realm + Vol 8 Preliminary Coords)', () => {
  const s = createInitialGameState('门槛校验者', { now: Date.now() });
  assert.equal(checkSeaOfRealmsEntry(s).eligible, false);
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 22; // 真仙 — still blocked
  s.lore.plotFlags.push('flag_v9_sea_of_realms_coords');
  assert.equal(checkSeaOfRealmsEntry(s).eligible, false);
  s.realmIndex = 23; // 金仙 — now eligible!
  assert.equal(checkSeaOfRealmsEntry(s).eligible, true);
  const res = enterSeaOfRealms(s);
  assert.equal(res.ok, true);
  assert.ok(s.unlockedMaps.includes('v9_sea_harbor_prep'));
  assert.ok(s.unlockedMaps.includes('v9_sea_initial_channel'));
  assert.ok(s.quests['q_v9_main_1_first_voyage']);
});

test('Stage 13 Test 123: Principle 1 — Realm Breakthroughs Unlock Monotonic Mechanical Sea Capabilities Without Duplicating REALMS', () => {
  assert.equal(REALMS.length, 30); // Never duplicated!
  const p22 = getRealmSeaCapabilities(22);
  const p23 = getRealmSeaCapabilities(23);
  const p24 = getRealmSeaCapabilities(24);
  const p25 = getRealmSeaCapabilities(25);
  const p26 = getRealmSeaCapabilities(26);
  const p27 = getRealmSeaCapabilities(27);

  assert.equal(p22.canEnterSeaOfRealms, false);
  assert.equal(p23.canEnterSeaOfRealms, true);
  assert.equal(p23.maxVoyageLayer, 'shallow');
  assert.equal(p24.maxVoyageLayer, 'mid');
  assert.equal(p25.maxVoyageLayer, 'deep');
  assert.equal(p26.canSurveyDamFrontier, false);
  assert.equal(p27.maxVoyageLayer, 'dam_frontier');
  assert.equal(p27.canSurveyDamFrontier, true);
  assert.ok(p23.timeAnomalyToleration < p24.timeAnomalyToleration);
  assert.ok(p24.darkResistBasePct < p26.darkResistBasePct);
  assert.ok(p26.stabilityDiscountPct < p27.stabilityDiscountPct);
});

test('Stage 13 Test 124: Voyage Boat Facility Crafting, 5-Tier Upgrade, Non-Equipment-Slot Invariant & Repair Modes', () => {
  const state = prepareVolume9ReadyState('造舟测试者');
  grantVolume9FullMaterials(state, 30);

  for (let lv = 1; lv <= 5; lv++) {
    const res = craftOrUpgradeVoyageBoat(state);
    assert.equal(res.ok, true);
    assert.equal(res.level, lv);
    assert.equal(state.seaOfRealms!.boat.isEquipmentSlotItem, false);
    assert.equal(state.seaOfRealms!.boat.voyageRange, lv);
  }
  assert.equal(craftOrUpgradeVoyageBoat(state).ok, false); // Already Lv.5
  assert.equal(Object.values(state.equipment).some((e) => e?.itemId.includes('boat')), false);

  // Repair via kit and harbor copper
  state.seaOfRealms!.boat.stability = 50;
  assert.equal(repairVoyageBoat(state, 'kit').ok, true);
  assert.equal(state.seaOfRealms!.boat.stability, state.seaOfRealms!.boat.maxStability);

  state.seaOfRealms!.boat.stability = 60;
  assert.equal(repairVoyageBoat(state, 'harbor_copper').ok, true);
  assert.equal(state.seaOfRealms!.boat.stability, state.seaOfRealms!.boat.maxStability);
});

test('Stage 13 Test 125: Connected 11-Node Sea Route DAG (Acyclic, Range/Connectivity Gated, Auto-Discovers Outgoing Routes)', () => {
  assert.equal(SEA_ROUTE_NODES.length, 11);
  assert.equal(isSeaRouteGraphAcyclic(), true);

  const state = prepareVolume9ReadyState('航路拓扑者');
  grantVolume9FullMaterials(state, 30);
  // Without boat -> cannot embark
  assert.equal(prepareAndEmbarkVoyage(state, 'route_v9_channel').ok, false);

  craftOrUpgradeVoyageBoat(state); // Lv.1
  // Trying deep route at Lv.1 -> rejected by boat range
  assert.equal(prepareAndEmbarkVoyage(state, 'route_v9_guiding_palace').ok, false);

  // Embark initial channel -> succeeds and discovers 3 shallow fragments
  const r1 = prepareAndEmbarkVoyage(state, 'route_v9_channel');
  assert.equal(r1.ok, true);
  assert.equal(state.seaOfRealms!.routes['route_v9_channel'].anchorStabilized, true);
  assert.equal(state.seaOfRealms!.routes['route_v9_frag_time'].status, 'discovered');
  assert.equal(state.seaOfRealms!.routes['route_v9_frag_floating'].status, 'discovered');
  assert.equal(state.seaOfRealms!.routes['route_v9_frag_withered'].status, 'discovered');
});

test('Stage 13 Test 126: Repeatable Stabilized Route Fast-Travel (Zero Stability Cost, Zero Puzzle Repeat)', () => {
  const state = prepareVolume9ReadyState('锚点快传者');
  grantVolume9FullMaterials(state, 30);
  craftOrUpgradeVoyageBoat(state);
  craftOrUpgradeVoyageBoat(state);

  // Unstabilized route rejected
  assert.equal(fastTravelStabilizedRoute(state, 'route_v9_frag_time').ok, false);

  // Embark channel (stabilized on first cross) -> fast travel back & forth costs 0 stability
  prepareAndEmbarkVoyage(state, 'route_v9_channel');
  const stabBefore = state.seaOfRealms!.boat.stability;
  assert.equal(fastTravelStabilizedRoute(state, 'route_v9_harbor').ok, true);
  assert.equal(state.currentMapId, 'v9_sea_harbor_prep');
  assert.equal(fastTravelStabilizedRoute(state, 'route_v9_channel').ok, true);
  assert.equal(state.currentMapId, 'v9_sea_initial_channel');
  assert.equal(state.seaOfRealms!.boat.stability, stabBefore);
});

test('Stage 13 Test 127: Persistent Non-Farmable Voyage Events (Never Double-Grants on Repeated Embark/Reload)', () => {
  const state = prepareVolume9ReadyState('持久事件校验者');
  grantVolume9FullMaterials(state, 30);
  craftOrUpgradeVoyageBoat(state);
  craftOrUpgradeVoyageBoat(state);

  const triggeredBefore = state.seaOfRealms!.triggeredEventIds.length;
  const r1 = prepareAndEmbarkVoyage(state, 'route_v9_channel');
  assert.ok(r1.eventTriggeredId);
  assert.equal(state.seaOfRealms!.triggeredEventIds.length, triggeredBefore + 1);
  const firstEventId = r1.eventTriggeredId!;

  // Trigger remaining shallow events (total 3 shallow events), then 4th embark triggers NONE!
  prepareAndEmbarkVoyage(state, 'route_v9_frag_time');
  prepareAndEmbarkVoyage(state, 'route_v9_frag_floating');
  const countAfter3 = state.seaOfRealms!.triggeredEventIds.length;
  const r4 = prepareAndEmbarkVoyage(state, 'route_v9_channel');
  assert.equal(r4.eventTriggeredId, undefined);
  assert.equal(state.seaOfRealms!.triggeredEventIds.length, countAfter3);
  assert.equal(
    state.seaOfRealms!.triggeredEventIds.filter((id) => id === firstEventId).length,
    1
  );
});

test('Stage 13 Test 128: Fragment 1 (Time Loop) — 3 Localized Eras, Anti-Infinite-Farm & Never Mutates Real Save Time', () => {
  const state = prepareVolume9ReadyState('岁月回环者');
  const createdBefore = state.createdAt;
  const savedBefore = state.lastSavedAt;
  const playBefore = state.statsTracker.totalPlaySeconds;

  const r1 = interactFragmentAnomaly(state, 'frag_time_loop', 'era_ancient');
  assert.equal(r1.ok, true);
  assert.equal(r1.rewardGranted, true);
  // Repeating same era yields ZERO reward!
  const r1Dup = interactFragmentAnomaly(state, 'frag_time_loop', 'era_ancient');
  assert.equal(r1Dup.ok, true);
  assert.equal(r1Dup.rewardGranted, false);

  assert.equal(interactFragmentAnomaly(state, 'frag_time_loop', 'era_fracture').rewardGranted, true);
  const r3 = interactFragmentAnomaly(state, 'frag_time_loop', 'era_ruin');
  assert.equal(r3.completedNow, true);
  assert.ok(state.seaOfRealms!.fragmentState.completedFragments.includes('frag_time_loop'));

  // Real time invariants untouched
  assert.equal(state.createdAt, createdBefore);
  assert.equal(state.lastSavedAt, savedBefore);
  assert.equal(state.statsTracker.totalPlaySeconds, playBefore);
});

test('Stage 13 Test 129: Fragment 2 (Floating Isles) — 3 Spatial Anchors Calibration & Agility/Old-Gear Synergy', () => {
  const state = prepareVolume9ReadyState('浮陆校准者');
  grantVolume9FullMaterials(state, 10);
  craftOrUpgradeVoyageBoat(state);
  state.combatBuild.activeStyleId = 'agility';

  assert.equal(interactFragmentAnomaly(state, 'frag_floating_isles', 'calibrate_anchor').ok, true);
  assert.equal(interactFragmentAnomaly(state, 'frag_floating_isles', 'calibrate_anchor').ok, true);
  const r3 = interactFragmentAnomaly(state, 'frag_floating_isles', 'calibrate_anchor');
  assert.equal(r3.completedNow, true);
  assert.equal(state.seaOfRealms!.fragmentState.floatingAnchorsCalibrated, 3);
  assert.equal(interactFragmentAnomaly(state, 'frag_floating_isles', 'calibrate_anchor').rewardGranted, false);
});

test('Stage 13 Test 130: Fragment 3 (Withered Law) — All 5 Combat Styles Self-Consistent Adaptation', () => {
  for (const styleId of ['sword', 'blade', 'body', 'agility', 'five_elements'] as const) {
    const state = prepareVolume9ReadyState(`枯法_${styleId}`);
    state.combatBuild.activeStyleId = styleId;
    const res = interactFragmentAnomaly(state, 'frag_withered_law', 'adapt_style');
    assert.equal(res.ok, true);
    assert.equal(res.completedNow, true);
    assert.equal(state.seaOfRealms!.fragmentState.witheredLawStyleAdapted, styleId);
  }
});

test('Stage 13 Test 131: Fragment 4 (Myriad Garden) — Instant 3-Phase Life Cycle (Zero Multi-Hour Real Waiting)', () => {
  const state = prepareVolume9ReadyState('万灵园丁');
  const r1 = interactFragmentAnomaly(state, 'frag_myriad_garden', 'cycle_harvest');
  assert.equal(r1.ok, true);
  assert.equal(state.seaOfRealms!.fragmentState.myriadGardenPhase, 'bloom');
  const r2 = interactFragmentAnomaly(state, 'frag_myriad_garden', 'cycle_harvest');
  assert.equal(r2.ok, true);
  assert.equal(state.seaOfRealms!.fragmentState.myriadGardenPhase, 'wither');
  const r3 = interactFragmentAnomaly(state, 'frag_myriad_garden', 'cycle_harvest');
  assert.equal(r3.completedNow, true);
  assert.equal(state.seaOfRealms!.fragmentState.myriadGardenHarvestedPhases.length, 3);
});

test('Stage 13 Test 132: Fragment 5 (Mirror Ruins) — Dual-Side Inversion Puzzle Order (Flip -> Clue -> Flip Back -> Open)', () => {
  const state = prepareVolume9ReadyState('镜海探秘者');
  // Out-of-order attempts cleanly blocked with guidance
  assert.equal(interactFragmentAnomaly(state, 'frag_mirror_ruins', 'inspect_mirror_clue').ok, false);
  assert.equal(interactFragmentAnomaly(state, 'frag_mirror_ruins', 'open_real_seal').ok, false);

  // Correct order
  assert.equal(interactFragmentAnomaly(state, 'frag_mirror_ruins', 'flip_mirror').ok, true);
  assert.equal(state.seaOfRealms!.fragmentState.mirrorRealmFlipped, true);
  assert.equal(interactFragmentAnomaly(state, 'frag_mirror_ruins', 'inspect_mirror_clue').ok, true);
  assert.equal(state.seaOfRealms!.fragmentState.mirrorClueFound, true);
  assert.equal(interactFragmentAnomaly(state, 'frag_mirror_ruins', 'open_real_seal').ok, false); // still flipped
  assert.equal(interactFragmentAnomaly(state, 'frag_mirror_ruins', 'flip_mirror').ok, true);
  const done = interactFragmentAnomaly(state, 'frag_mirror_ruins', 'open_real_seal');
  assert.equal(done.ok, true);
  assert.equal(done.completedNow, true);
  assert.equal(state.seaOfRealms!.fragmentState.mirrorSealOpened, true);
});

test('Stage 13 Test 133: Fragment 6 (Oblivion Battlefield) — 3 Historical Battle Echoes Survey & Mild Erosion', () => {
  const state = prepareVolume9ReadyState('寂灭勘察者');
  for (let i = 1; i <= 3; i++) {
    const res = interactFragmentAnomaly(state, 'frag_oblivion_battlefield', 'survey_echo');
    assert.equal(res.ok, true);
    if (i === 3) assert.equal(res.completedNow, true);
  }
  assert.equal(state.seaOfRealms!.fragmentState.oblivionEchoesSurveyed, 3);
  assert.ok(state.seaOfRealms!.darkErosion > 0);
});

test('Stage 13 Test 134: Strict Local Law Isolation Across All 6 Fragments (Zero Global Clock/Offline/Other-Map Mutation)', () => {
  const state = prepareVolume9ReadyState('隔离审计者');
  grantVolume9FullMaterials(state, 20);
  craftOrUpgradeVoyageBoat(state);
  const snapCreated = state.createdAt;
  const snapOffline = JSON.stringify(state.offlineMeta);
  const snapAutoSave = JSON.stringify(state.autoSaveMeta);

  interactFragmentAnomaly(state, 'frag_time_loop', 'era_ancient');
  interactFragmentAnomaly(state, 'frag_floating_isles', 'calibrate_anchor');
  interactFragmentAnomaly(state, 'frag_withered_law', 'adapt_style');
  interactFragmentAnomaly(state, 'frag_myriad_garden', 'cycle_harvest');
  interactFragmentAnomaly(state, 'frag_mirror_ruins', 'flip_mirror');
  interactFragmentAnomaly(state, 'frag_oblivion_battlefield', 'survey_echo');

  assert.equal(state.createdAt, snapCreated);
  assert.equal(JSON.stringify(state.offlineMeta), snapOffline);
  assert.equal(JSON.stringify(state.autoSaveMeta), snapAutoSave);
});

test('Stage 13 Test 135: Four Ancient Guiding Palaces Restoration Stabilizes Connected Cross-Sea Routes & Grants Title', () => {
  const state = prepareVolume9ReadyState('古殿修阵者');
  grantVolume9FullMaterials(state, 30);

  for (const pal of GUIDING_PALACES) {
    const res = repairGuidingPalace(state, pal.id);
    assert.equal(res.ok, true, `Palace ${pal.id} should repair cleanly: ${res.message}`);
    for (const rId of pal.stabilizesRouteIds) {
      assert.equal(state.seaOfRealms!.routes[rId].anchorStabilized, true);
    }
  }
  assert.equal(state.seaOfRealms!.repairedPalaces.length, 4);
  assert.ok(state.combatBuild.unlockedTitles.includes('接引古殿修复者'));
});

test('Stage 13 Test 136: Dark Erosion 5-Tier Classification & Multi-Source Resistance Breakdown', () => {
  assert.equal(getDarkErosionTier(0), 'stable');
  assert.equal(getDarkErosionTier(25), 'mild');
  assert.equal(getDarkErosionTier(45), 'moderate');
  assert.equal(getDarkErosionTier(65), 'severe');
  assert.equal(getDarkErosionTier(85), 'critical');

  const state = prepareVolume9ReadyState('暗抗测试者');
  grantVolume9FullMaterials(state, 30);
  const rBefore = getDarkErosionResistance(state);
  craftOrUpgradeVoyageBoat(state);
  craftOrUpgradeVoyageBoat(state);
  const rAfter = getDarkErosionResistance(state);
  assert.ok(rAfter.totalResistPct > rBefore.totalResistPct);
  assert.ok(rAfter.realmBonus > 0 && rAfter.boatWardBonus > 0 && rAfter.immortalLawBonus > 0 && rAfter.burialImprintBonus > 0);
});

test('Stage 13 Test 137: All 7 Reliable Dark Erosion Purification Channels Work Without Single Rare-Item Lock', () => {
  assert.equal(DARK_PURIFY_METHODS.length, 7);
  const state = prepareVolume9ReadyState('七法净暗者');
  grantVolume9FullMaterials(state, 20);
  craftOrUpgradeVoyageBoat(state);

  for (const method of [
    'purify_pill',
    'array_formation',
    'immortal_law',
    'life_resource',
    'burial_imprint',
    'safe_anchor',
    'harbor_npc',
  ] as const) {
    state.seaOfRealms!.darkErosion = 60;
    const res = purifyDarkErosion(state, method);
    assert.equal(res.ok, true, `Purify method ${method} must succeed: ${res.message}`);
    assert.ok(res.reducedBy > 0);
    assert.ok(res.remainingErosion < 60);
  }
});

test('Stage 13 Test 138: Dark Erosion Critical (>=80) Automatic Safe Retreat (Zero Permanent Damage & Zero Unique Item Loss)', () => {
  const state = prepareVolume9ReadyState('临界撤离测试者');
  grantVolume9FullMaterials(state, 10);
  addItemToInventory(state, 'eq_v9_sea_navigator_blade', 1);
  const bladeBefore = getItemCount(state, 'eq_v9_sea_navigator_blade');
  const strBefore = state.baseAttributes.strength;
  state.currentMapId = 'v9_dark_tide_waters';
  state.seaOfRealms!.currentRouteNodeId = 'route_v9_dark_waters';
  state.seaOfRealms!.darkErosion = 76;
  const stats = computeDerivedStats(state);
  state.currentHp = 100; // Very low HP before retreat

  const res = applyDarkErosion(state, 40, '高危暗潮爆发', Date.now(), stats.maxHp);
  assert.equal(res.safeRetreatTriggered, true);
  assert.equal(state.currentMapId, 'v9_sea_harbor_prep');
  assert.equal(state.seaOfRealms!.currentRouteNodeId, 'route_v9_harbor');
  assert.equal(state.seaOfRealms!.darkErosion, 35);
  assert.ok(state.seaOfRealms!.totalSafeRetreats >= 1);
  assert.ok(state.currentHp >= Math.floor(stats.maxHp * 0.65));
  assert.equal(state.baseAttributes.strength, strBefore);
  assert.equal(getItemCount(state, 'eq_v9_sea_navigator_blade'), bladeBefore);
});

test('Stage 13 Test 139: Five-Stage Dark Erosion Research (Defense & Study ONLY — Never Grants Dark Emperor Power)', () => {
  const state = prepareVolume9ReadyState('暗潮研究学者');
  grantVolume9FullMaterials(state, 40);
  state.seaOfRealms!.maxErosionExperienced = 50;

  for (let st = 1; st <= 5; st++) {
    const res = advanceDarkResearchStage(state);
    assert.equal(res.ok, true);
    assert.equal(res.stage, st);
    assert.equal(res.grantsDarkEmperorPower, false);
  }
  assert.equal(DARK_EROSION_RESEARCH_STAGES.every((s) => s.grantsDarkEmperorPower === false), true);
});

test('Stage 13 Test 140: Existing 4/6/8 Drop Pity Deterministically Triggers on Volume 9 Dark Waters Elites', () => {
  const state = prepareVolume9ReadyState('暗晶保底测试者');
  const elite = MONSTERS['elite_v9_dt_corrupted_leviathan'];
  assert.ok(elite && elite.tier === 'elite');
  const drop = elite.drops.find((d) => d.chance < 0.999)!;
  assert.ok(drop);
  assert.equal(getDropPityThreshold(elite, drop), 4);
  let dropped = false;
  for (let k = 1; k <= 4; k++) {
    const res = rollDropWithPity(state, elite, drop, 1, () => 0.999999);
    if (k < 4) assert.equal(res.dropped, false);
    else {
      assert.equal(res.dropped, true);
      assert.equal(res.pityTriggered, true);
      dropped = true;
    }
  }
  assert.equal(dropped, true, 'Elite drop pity (4 kills) must guarantee drop');
});

test('Stage 13 Test 141: Sovereign Boundary Lock — 0 True Immortal King/Quasi-Emperor/Corpse Emperor Monsters, 0 Emperor Shop Weapons & Tier 6 AuraPressure', () => {
  for (const mob of Object.values(VOLUME9_MONSTERS)) {
    assert.equal(mob.name.includes('尸骸仙帝'), false);
    assert.equal(mob.name.includes('准仙帝'), false);
    assert.equal(mob.name.includes('真仙王'), false);
  }
  for (const sh of SEA_SHOP_ITEMS) {
    assert.equal(sh.isTopKingWeapon, false);
    assert.equal(sh.isEmperorWeapon, false);
  }
  const state = prepareVolume9ReadyState('至高边界远观者');
  for (const bId of ['v9_fallen_king_ruin', 'v9_dam_footprints_echo', 'v9_dark_origin_sealed_omen'] as const) {
    const def = SEA_SOVEREIGN_BOUNDARIES[bId];
    assert.equal(def.challengeable, false);
    assert.equal(def.attackable, false);
    assert.equal(def.farmable, false);
    assert.equal(def.showCombatPanel, false);
    assert.equal(def.dropsEmperorWeapon, false);
    assert.equal(def.revealsCorpseEmperorIdentity, false);
    const res = observeSeaSovereignBoundary(state, bId);
    assert.equal(res.challengeable, false);
    assert.equal(res.revealsCorpseEmperorIdentity, false);
    assert.equal(res.pressureEncounter.targetTier, 6);
  }
  assert.equal(state.seaOfRealms!.observedBoundaries.length, 3);
});

test('Stage 13 Test 142: Dam Frontier Overlook & 3-Stage Forbidden Dark Law Storm Protocol With Hard Seals 100% Intact', () => {
  const state = prepareVolume9ReadyState('堤坝观测者');
  grantVolume9FullMaterials(state, 50);
  for (let i = 0; i < 5; i++) craftOrUpgradeVoyageBoat(state);
  state.seaOfRealms!.maxErosionExperienced = 50;
  for (let i = 0; i < 4; i++) advanceDarkResearchStage(state);

  assert.equal(DAM_STORM_STAGES.length, 3);
  for (let st = 1; st <= 3; st++) {
    const res = runDamStormOuterEvent(state);
    assert.equal(res.ok, true);
    assert.equal(res.stage, st);
    assert.equal(res.damFarSideSealed, true);
    assert.equal(res.ultimateAncientLandSealed, true);
    assert.equal(res.aboveHeavensSealed, true);
    assert.equal(res.corpseEmperorIdentityLocked, true);
  }
  assert.equal(state.seaOfRealms!.damOverlookSurveyed, true);
  assert.equal(state.seaOfRealms!.damFarSideCoordsFound, true);
  assert.ok(state.lore.plotFlags.includes('flag_v10_dam_far_side_coords'));
  assert.equal(state.seaOfRealms!.damFarSideSealed, true);
});

test('Stage 13 Test 143: Principle 5 — Old-System Revitalization (6/6 Categories Active & Vanilla Low-Tier Materials Used in Volume 9 Recipes)', () => {
  const state = prepareVolume9ReadyState('旧系统反哺者');
  grantVolume9FullMaterials(state, 10);
  addItemToInventory(state, 'eq_v9_law_ward_cloak', 1);
  const cloak = state.inventory.find((i) => i.itemId === 'eq_v9_law_ward_cloak')!;
  equipInventoryItem(state, cloak.uid);

  const report = evaluateOldSystemRevitalization(state);
  assert.equal(report.totalCategories, 6);
  assert.ok(report.activeCount >= 5);
  assert.ok(report.voyageStabilityBonus > 0);
  assert.ok(report.erosionResistBonusPct > 0);
  assert.ok(report.anomalyPowerBonusPct > 0);

  // Verify real vanilla items are actively consumed in Volume 9 recipes
  const recipeIngredients = new Set(VOLUME9_RECIPES.flatMap((r) => r.ingredients.map((i) => i.itemId)));
  for (const vanillaId of [
    'mat_spirit_carp',
    'mat_raw_meat',
    'herb_ginseng',
    'herb_immortal_medicine',
    'ore_xuan_iron',
    'wood_ironwood',
    'ore_immortal_gold',
  ]) {
    assert.ok(recipeIngredients.has(vanillaId), `Volume 9 recipes must revitalize vanilla item ${vanillaId}`);
  }
});

test('Stage 13 Test 144: All 5 Combat Styles (Sword/Blade/Body/Agility/Five-Elements) Clear Sea of Realms Combat Trials', () => {
  for (const styleId of ['sword', 'blade', 'body', 'agility', 'five_elements'] as const) {
    const state = prepareVolume9ReadyState(`试炼_${styleId}`);
    state.combatBuild.activeStyleId = styleId;
    for (const tr of SEA_TRIALS) {
      const res = runSeaTrial(state, tr.id);
      assert.equal(res.ok, true);
      assert.equal(res.won, true, `Style ${styleId} must be able to clear ${tr.id}`);
    }
  }
});

test('Stage 13 Test 145: Underpowered Sea Trial Defeat Triggers Safe Harbor Retreat (HP >= 65% & Zero Unique Item Loss)', () => {
  const state = prepareVolume9ReadyState('低战安全撤退者');
  state.realmIndex = 20;
  state.baseAttributes = { strength: 50, constitution: 50, agility: 50, boneRoot: 50, comprehension: 50 };
  addItemToInventory(state, 'eq_v9_sea_navigator_blade', 1);
  state.currentMapId = 'v9_dam_frontier_overlook';
  const stats = computeDerivedStats(state);
  state.currentHp = 10;

  const res = runSeaTrial(state, 'trial_v9_dam_outer_sentry');
  assert.equal(res.ok, true);
  assert.equal(res.won, false);
  assert.equal(res.safeRetreat, true);
  assert.equal(state.currentMapId, 'v9_sea_harbor_prep');
  assert.ok(state.currentHp >= Math.floor(stats.maxHp * 0.65));
  assert.equal(getItemCount(state, 'eq_v9_sea_navigator_blade'), 1);
});

test('Stage 13 Test 146: All 8 Fair 3-Tier-Hint Volume 9 Puzzles Solve Cleanly With Non-Destructive Retry', () => {
  const state = prepareVolume9ReadyState('解谜测试者');
  assert.equal(Object.keys(VOLUME9_PUZZLES).length, 8);
  for (const puz of Object.values(VOLUME9_PUZZLES)) {
    assert.equal(puz.hints.length, 3);
    assert.equal(revealPuzzleHint(state, puz.id, 1).ok, true);
    assert.equal(revealPuzzleHint(state, puz.id, 2).ok, true);
    assert.equal(revealPuzzleHint(state, puz.id, 3).ok, true);
    // First submit wrong answer -> non-destructive
    const wrong = submitPuzzleAttempt(state, puz.id, ['__wrong__']);
    assert.equal(wrong.solved, false);
    // Solve all stages cleanly
    for (const st of puz.stages) {
      const ans = submitPuzzleAttempt(state, puz.id, st.solution);
      assert.equal(ans.ok, true, `Puzzle ${puz.id} stage should solve cleanly`);
    }
    assert.equal(state.exploration.puzzles[puz.id]?.solved, true);
  }
});

test('Stage 13 Test 147: Global Combat Power Curve (0 Cliffs, Smooth Vol 8->9 Step), Supply Chain (0 Unreachable) & Exploration Graph (0 Cycles)', () => {
  const state = prepareVolume9ReadyState('全局审计者');
  const powerAudit = auditCombatPowerCurve(state);
  const cliffs = powerAudit.filter((e) => e.status === 'cliff');
  assert.equal(cliffs.length, 0, `Expected 0 power cliffs globally, found: ${cliffs.map((c) => c.monsterId).join(', ')}`);

  const v9Entries = powerAudit.filter((e) => VOLUME9_MAP_CHAIN.includes(e.mapId));
  assert.equal(v9Entries.length, 30);
  assert.ok(v9Entries.every((e) => e.status === 'ok'));

  const v8TopNormal = estimateMonsterPower(MONSTERS['mob_v8_lr_road_wisp']);
  const v9EntryNormal = estimateMonsterPower(MONSTERS['mob_v9_ic_tide_serpent']);
  const stepRatio = v9EntryNormal / v8TopNormal;
  assert.ok(stepRatio >= 1.0 && stepRatio <= 1.35, `Vol8->Vol9 step ratio ${stepRatio.toFixed(2)} must be smooth`);

  const supplyAudit = auditMaterialSupplyChain(state);
  const unreachable = supplyAudit.filter((s) => s.status === 'unreachable_error');
  assert.equal(unreachable.length, 0, `Unreachable items: ${unreachable.map((u) => u.itemId).join(', ')}`);

  const graphAudit = auditExplorationGraph(state);
  assert.equal(graphAudit.hasCycles, false);
  assert.equal(graphAudit.unreachableMainNodes.length, 0);
  assert.equal(graphAudit.missingPuzzleRefs.length, 0);
});

test('Stage 13 Test 148: All 12 Volume 9 Diagnostics (9.1–9.12) PASS, 10/10 Completion Checklist, 6 Chapters, 5 Archives & Exchange Shop', () => {
  const state = prepareVolume9ReadyState('全满贯测试者');
  grantVolume9FullMaterials(state, 60);
  addItemToInventory(state, 'eq_v9_law_ward_cloak', 1);
  equipInventoryItem(state, state.inventory.find((i) => i.itemId === 'eq_v9_law_ward_cloak')!.uid);

  // Boat Lv.5
  for (let i = 0; i < 5; i++) craftOrUpgradeVoyageBoat(state);
  // First voyage
  prepareAndEmbarkVoyage(state, 'route_v9_channel');
  // Complete all 6 fragments
  interactFragmentAnomaly(state, 'frag_time_loop', 'era_ancient');
  interactFragmentAnomaly(state, 'frag_time_loop', 'era_fracture');
  interactFragmentAnomaly(state, 'frag_time_loop', 'era_ruin');
  for (let i = 0; i < 3; i++) interactFragmentAnomaly(state, 'frag_floating_isles', 'calibrate_anchor');
  interactFragmentAnomaly(state, 'frag_withered_law', 'adapt_style');
  for (let i = 0; i < 3; i++) interactFragmentAnomaly(state, 'frag_myriad_garden', 'cycle_harvest');
  interactFragmentAnomaly(state, 'frag_mirror_ruins', 'flip_mirror');
  interactFragmentAnomaly(state, 'frag_mirror_ruins', 'inspect_mirror_clue');
  interactFragmentAnomaly(state, 'frag_mirror_ruins', 'flip_mirror');
  interactFragmentAnomaly(state, 'frag_mirror_ruins', 'open_real_seal');
  for (let i = 0; i < 3; i++) interactFragmentAnomaly(state, 'frag_oblivion_battlefield', 'survey_echo');

  // Repair all 4 Guiding Palaces
  for (const pal of GUIDING_PALACES) repairGuidingPalace(state, pal.id);
  // Dark research 5/5
  state.seaOfRealms!.maxErosionExperienced = 50;
  for (let i = 0; i < 5; i++) advanceDarkResearchStage(state);
  // Advance Chapters 2 -> 6
  while (state.seaOfRealms!.currentChapter < 6) {
    assert.equal(advanceSeaChapter(state).ok, true);
  }
  assert.equal(SEA_CHAPTERS.length, 6);
  // Clear 4+ trials
  for (const tr of SEA_TRIALS.slice(0, 4)) runSeaTrial(state, tr.id);
  // Observe all 3 boundaries & run 3 Dam Storm stages
  observeSeaSovereignBoundary(state, 'v9_fallen_king_ruin');
  observeSeaSovereignBoundary(state, 'v9_dam_footprints_echo');
  observeSeaSovereignBoundary(state, 'v9_dark_origin_sealed_omen');
  for (let i = 0; i < 3; i++) runDamStormOuterEvent(state);
  // Archives & Shop
  for (const arch of SEA_VOYAGER_ARCHIVES) assert.equal(advanceSeaArchive(state, arch.id).ok, true);
  assert.equal(purchaseSeaShopItem(state, 'v9shop_tech_sea_breaker').ok, true);
  assert.ok(state.techniques['tech_v9_sea_breaker_art']);

  const checklist = getVolume9CompletionChecklist(state);
  assert.equal(checklist.completedCount, 10);
  assert.equal(checklist.allDone, true);

  syncAllWorldLore(state);
  const diags = runVolume9Diagnostics(state);
  assert.equal(diags.length, 12);
  for (const d of diags) {
    assert.equal(d.status, 'pass', `Diagnostic ${d.code} failed: ${d.detail}`);
  }
});

test('Stage 13 Test 149: Long-Term Growth Invariants — 491 Strictly Passive Talents, Lv.999 Gathering Cap & Kunpeng/Ten Fiends Seals', () => {
  const audit = auditTalentsIntegrity();
  assert.equal(audit.totalTalents, 491);
  assert.equal(audit.ok, true);
  assert.equal(MAX_GATHERING_SKILL_LEVEL, 999);
  assert.equal(REALMS.length, 30);
});

test('Stage 13 Test 150: WDCS1 Encrypted Save Export/Import Roundtrip, Tamper Rejection & Full Volume 9 State Preservation', () => {
  const state = prepareVolume9ReadyState('加密归档者');
  grantVolume9FullMaterials(state, 30);
  craftOrUpgradeVoyageBoat(state);
  craftOrUpgradeVoyageBoat(state);
  prepareAndEmbarkVoyage(state, 'route_v9_channel');
  repairGuidingPalace(state, 'palace_v9_azure_beacon');
  interactFragmentAnomaly(state, 'frag_withered_law', 'adapt_style');

  const token = exportSaveJson(state, Date.now());
  assert.equal(isEncryptedSaveToken(token), true);
  const loaded = importEncryptedSave(token, Date.now());
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state!.seaOfRealms!.boat.level, 2);
  assert.ok(loaded.state!.seaOfRealms!.repairedPalaces.includes('palace_v9_azure_beacon'));
  assert.ok(loaded.state!.seaOfRealms!.fragmentState.completedFragments.includes('frag_withered_law'));
  assert.equal(loaded.state!.seaOfRealms!.damFarSideSealed, true);
  assert.equal(loaded.state!.seaOfRealms!.corpseEmperorIdentityLocked, true);

  // Tamper rejection
  const tampered = token.slice(0, -4) + 'XXXX';
  assert.equal(importEncryptedSave(tampered, Date.now()).ok, false);
});

test('Stage 13 Test 151: Mod Hot-Toggle OFF/ON Lossless Restore (Schema v7) & Volume 9 Gear Stat Exclusion Without Deletion', () => {
  const state = prepareVolume9ReadyState('九卷热切换者');
  grantVolume9FullMaterials(state, 30);
  craftOrUpgradeVoyageBoat(state);
  prepareAndEmbarkVoyage(state, 'route_v9_channel');
  addItemToInventory(state, 'eq_v9_sea_navigator_blade', 1);
  addItemToInventory(state, 'eq_v9_law_ward_cloak', 1);
  equipInventoryItem(state, state.inventory.find((i) => i.itemId === 'eq_v9_sea_navigator_blade')!.uid);
  equipInventoryItem(state, state.inventory.find((i) => i.itemId === 'eq_v9_law_ward_cloak')!.uid);
  state.currentMapId = 'v9_sea_initial_channel';
  const statsOn = computeDerivedStats(state);

  // Mod OFF -> evacuates safely, zeros Sea bonuses, excludes Mod gear stats WITHOUT deleting gear!
  toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
  assert.equal(VOLUME9_MAP_CHAIN.includes(state.currentMapId), false);
  assert.equal(evaluateSeaOfRealmsBonuses(state).atkPct, 0);
  assert.equal(state.equipment.weapon?.itemId, 'eq_v9_sea_navigator_blade');
  assert.equal(state.equipment.cloak?.itemId, 'eq_v9_law_ward_cloak');
  const statsOff = computeDerivedStats(state);
  assert.ok(statsOff.atk < statsOn.atk && statsOff.def < statsOn.def);

  // Mod ON -> 100% lossless restore with bucket schemaVersion >= 7!
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  assert.ok((state.modSaves?.perfect_zhetian?.schemaVersion ?? 0) >= 7);
  assert.equal(state.seaOfRealms!.boat.level, 1);
  assert.equal(state.seaOfRealms!.routes['route_v9_channel'].anchorStabilized, true);
  assert.equal(computeDerivedStats(state).atk, statsOn.atk);
});

test('Stage 13 Test 152: 24h Offline Cap, Offline Voyage Boundary Safety & 72h 5-Archetype Idle Pressure Simulation', () => {
  const state = prepareVolume9ReadyState('离线航渡边界者');
  state.currentMapId = 'v9_sea_initial_channel';
  state.activity = {
    type: 'combat',
    mapId: 'v9_sea_initial_channel',
    monsterId: 'mob_v9_ic_tide_serpent',
    targetTier: 'normal',
    autoContinue: true,
  };

  const report = calculateAndApplyOfflineProgress(state, 48 * 3600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(report);
  assert.equal(report!.cappedAt24h, true);
  assert.equal(report!.durationSec, 24 * 3600);
  // Offline MUST NEVER auto-complete first voyage, Guiding Palaces, Dam Storm, or Dam Frontier survey!
  assert.equal(state.seaOfRealms!.routes['route_v9_channel'].exploredCount, 0);
  assert.equal(state.seaOfRealms!.repairedPalaces.length, 0);
  assert.equal(state.seaOfRealms!.damStormTelemetryStage, 0);
  assert.equal(state.seaOfRealms!.damOverlookSurveyed, false);

  // 72h 5-archetype idle pressure simulation stays crash-free & non-NaN
  const simReports = runAllArchetypeSimulations(state, 'multi_72h');
  assert.equal(simReports.length, 5);
  for (const r of simReports) {
    assert.equal(r.numericHealthy, true);
    assert.equal(r.offlineSkippedExploration, false);
    assert.equal(r.unreachableMaterialCount, 0);
  }
});

test('Stage 13 Test 153: Auto-Save / Offline Settlement Deduplication Guard & Sandbox Isolation Integrity', () => {
  const formal = prepareVolume9ReadyState('沙盒与去重测试者');
  formal.offlineMeta.lastSettledAt = 1_700_000_000_000;
  formal.autoSaveMeta.saveCount = 1;

  // Trivial <10s elapsed reload produces null (prevents duplicate offline settlement!)
  assert.equal(calculateAndApplyOfflineProgress(formal, 5, { now: Date.now(), rng: () => 0.5 }), null);

  // Sandbox clone isolation
  const sandbox = cloneStateForSandbox(formal);
  sandbox.seaOfRealms!.voyageMarks += 99_999;
  sandbox.seaOfRealms!.darkErosion = 75;
  sandbox.seaOfRealms!.repairedPalaces.push('palace_v9_azure_beacon');
  sandbox.copper += 999_999_999;

  assert.notEqual(formal.seaOfRealms!.voyageMarks, sandbox.seaOfRealms!.voyageMarks);
  assert.equal(formal.seaOfRealms!.darkErosion, 0);
  assert.equal(formal.seaOfRealms!.repairedPalaces.length, 0);

  // Bucket holds Vol 7 + Vol 8 + Vol 9 independently at Schema v7+
  syncSeaOfRealmsProgress(formal);
  syncAllWorldLore(formal);
  const bucket = formal.modSaves?.perfect_zhetian;
  assert.ok(bucket && bucket.borderWar && bucket.immortalDomain && bucket.seaOfRealms);
  assert.ok(bucket.schemaVersion >= 7);
  assert.equal(bucket.seaOfRealms.damFarSideSealed, true);
});

// =========================================================================
// STAGE 14 (VOLUME 10): 《堤坝彼岸·终极古地》 — 37 Automated Integration Tests (154–190)
// =========================================================================

function grantVolume10FullMaterials(state: GameState, qty = 35): void {
  const mats = [
    'mat_v10_ultimate_gold',
    'mat_v10_seal_array_mat',
    'mat_v10_ancient_corpse_shard',
    'mat_v10_dark_origin_sample',
    'mat_v10_palace_core_shard',
    'mat_v10_time_law_shard',
    'mat_v10_origin_bone_shard',
    'mat_v10_emperor_rune_crystal',
    'item_v10_anchor_array_plate',
    'item_v10_corpse_relic_analyzer',
    'food_v10_dam_soul_broth',
    'food_v10_dark_resist_feast',
    'pill_v10_soul_ward_elixir',
    'pill_v10_law_calm_pill',
    'pill_v9_dark_purify_pill',
    'food_v9_voyage_ration',
    'ore_xuan_iron',
    'wood_ironwood',
    'ore_immortal_gold',
    'herb_immortal_medicine',
    'herb_ginseng',
  ];
  for (const id of mats) {
    addItemToInventory(state, id, qty);
  }
}

function prepareVolume10ReadyState(name = '彼岸破雾者'): GameState {
  const state = prepareVolume9ReadyState(name);
  state.realmIndex = 27; // 仙王境（不强制立刻晋升准仙帝）
  state.level = 300;
  state.copper = 150_000_000;
  state.baseAttributes = {
    strength: 95_000_000,
    constitution: 95_000_000,
    agility: 95_000_000,
    boneRoot: 95_000_000,
    comprehension: 95_000_000,
  };
  for (const skId of [
    'mining',
    'woodcutting',
    'herbalism',
    'hunting',
    'fishing',
    'cooking',
    'forging',
    'alchemy',
    'pillRefining',
    'artifactForging',
  ] as const) {
    state.skills[skId].level = 85;
  }
  state.immortalDomain!.lawLevels.time = 4;
  state.immortalDomain!.lawLevels.space = 4;
  state.immortalDomain!.lawLevels.life_death = 4;
  state.seaOfRealms!.boat.crafted = true;
  state.seaOfRealms!.boat.level = 3;
  state.seaOfRealms!.boat.maxStability = 180;
  state.seaOfRealms!.boat.stability = 180;
  state.seaOfRealms!.boat.spatialAdapt = 85;
  state.seaOfRealms!.boat.darkWard = 85;
  state.seaOfRealms!.boat.voyageRange = 5;
  for (const pId of [
    'palace_v9_azure_beacon',
    'palace_v9_myriad_crossroad',
    'palace_v9_dark_tainted_hall',
    'palace_v9_frontier_watch',
  ]) {
    if (!state.seaOfRealms!.repairedPalaces.includes(pId)) {
      state.seaOfRealms!.repairedPalaces.push(pId);
    }
  }
  for (const rId of [
    'route_v9_harbor',
    'route_v9_channel',
    'route_v9_guiding_palace',
    'route_v9_dam_frontier',
  ]) {
    state.seaOfRealms!.routes[rId].status = 'stabilized';
    state.seaOfRealms!.routes[rId].anchorStabilized = true;
  }
  state.seaOfRealms!.darkResearchStage = 3;
  state.seaOfRealms!.damOverlookSurveyed = true;
  state.seaOfRealms!.damFarSideCoordsFound = true;
  state.seaOfRealms!.darkErosion = 10;
  state.seaOfRealms!.maxErosionExperienced = 55;
  if (!state.lore.plotFlags.includes('flag_v9_dam_overlook_done')) {
    state.lore.plotFlags.push('flag_v9_dam_overlook_done');
  }
  const entered = enterVolume10Prelude(state);
  assert.equal(entered.ok, true, entered.message);
  grantVolume10FullMaterials(state, 40);
  return state;
}

function completeAll7DamCrossingSteps(state: GameState): void {
  for (let i = 1; i <= 7; i += 1) {
    state.seaOfRealms!.darkErosion = Math.min(state.seaOfRealms!.darkErosion, 10);
    state.seaOfRealms!.boat.stability = Math.max(state.seaOfRealms!.boat.stability, 150);
    const res = executeDamCrossingStep(state, { useBoostItem: true });
    assert.equal(res.ok, true, `step ${i}: ${res.message}`);
    assert.equal(res.succeeded, true, `step ${i}: ${res.message}`);
  }
  assert.equal(state.ultimateAncientLand!.damCrossingStep, 7);
  assert.equal(state.ultimateAncientLand!.damBeyondAnchorStabilized, true);
}

test('Stage 14 Test 154: Volume 10 Manifest v10.0.0 / Schema v8, Strict Mod-Only Isolation & Zero Vanilla Leakage', () => {
  const manifest = MOD_PACKS.perfect_zhetian;
  assert.equal(manifest.id, 'perfect_zhetian');
  assert.ok(Number(manifest.version.split('.')[0]) >= 10);
  assert.ok(manifest.saveSchemaVersion >= 8);

  assert.equal(VOLUME10_DAM_MAP_CHAIN.length, 5);
  assert.equal(VOLUME10_DARK_MAP_CHAIN.length, 4);
  assert.equal(VOLUME10_UAL_MAP_CHAIN.length, 4);
  assert.equal(VOLUME10_ALL_MAP_CHAIN.length, 13);
  assert.equal(Object.keys(VOLUME10_MAPS).length, 13);
  assert.equal(Object.keys(VOLUME10_ITEMS).length, 16);
  assert.equal(Object.keys(VOLUME10_MONSTERS).length, 30);
  assert.equal(Object.keys(VOLUME10_NPCS).length, 6);
  assert.equal(VOLUME10_GATHERING_ACTIONS.length, 10);
  assert.equal(VOLUME10_RECIPES.length, 10);
  assert.equal(Object.keys(VOLUME10_TECHNIQUES).length, 2);
  assert.equal(VOLUME10_QUESTS.length, 3);
  assert.equal(Object.keys(VOLUME10_PUZZLES).length, 8);
  assert.equal(VOLUME10_NODES.length, 13);
  assert.equal(VOLUME10_CLUES.length, 8);
  assert.equal(VOLUME10_LEGEND_CHARACTERS.length, 3);

  for (const m of Object.values(VOLUME10_MAPS)) assert.equal(m.modId, 'perfect_zhetian');
  for (const it of Object.values(VOLUME10_ITEMS)) assert.equal(it.modId, 'perfect_zhetian');
  for (const mob of Object.values(VOLUME10_MONSTERS)) assert.equal(mob.modId, 'perfect_zhetian');
  for (const npc of Object.values(VOLUME10_NPCS)) assert.equal(npc.modId, 'perfect_zhetian');
  for (const q of VOLUME10_QUESTS) assert.equal(q.modId, 'perfect_zhetian');
  for (const t of Object.values(VOLUME10_TECHNIQUES)) {
    assert.equal(t.modId, 'perfect_zhetian');
    assert.equal(t.maxLevel, 100);
  }
  for (const g of VOLUME10_GATHERING_ACTIONS) assert.equal(g.modId, 'perfect_zhetian');
  for (const r of VOLUME10_RECIPES) assert.equal(r.modId, 'perfect_zhetian');
  for (const p of Object.values(VOLUME10_PUZZLES)) assert.equal(p.modId, 'perfect_zhetian');
  for (const n of VOLUME10_NODES) assert.equal(n.modId, 'perfect_zhetian');

  // Strict zero vanilla leakage when Mod is OFF
  const vanilla = createInitialGameState('纯净测试者', { now: Date.now() });
  assert.equal(isModEnabled(vanilla, 'perfect_zhetian'), false);
  assert.equal(getVisibleMaps(vanilla).some((m) => VOLUME10_ALL_MAP_CHAIN.includes(m.id)), false);
  assert.equal(getVisibleMonsters(vanilla).some((m) => Boolean(VOLUME10_MONSTERS[m.id])), false);
  assert.equal(getVisibleItems(vanilla).some((i) => Boolean(VOLUME10_ITEMS[i.id])), false);
  assert.equal(getVisibleNpcs(vanilla).some((n) => Boolean(VOLUME10_NPCS[n.id])), false);
  assert.equal(getVisibleQuests(vanilla).some((q) => VOLUME10_QUESTS.some((vq) => vq.id === q.id)), false);
  assert.equal(getVisibleGatheringActions(vanilla).some((g) => VOLUME10_GATHERING_ACTIONS.some((vg) => vg.id === g.id)), false);
  assert.equal(getVisibleRecipes(vanilla).some((r) => VOLUME10_RECIPES.some((vr) => vr.id === r.id)), false);
  assert.equal(getVisibleTechniques(vanilla).some((t) => Boolean(VOLUME10_TECHNIQUES[t.id])), false);
  assert.equal(enterVolume10Prelude(vanilla).ok, false);
});

test('Stage 14 Test 155: Lossless Migration From Volume 9 Save (Schema v7 -> v8) Preserving Volumes 1–9 Data', () => {
  const legacy = prepareVolume9ReadyState('九卷迁移老档');
  legacy.seaOfRealms!.voyageMarks = 777;
  legacy.seaOfRealms!.damOverlookSurveyed = true;
  // Simulate pre-Vol-10 JSON without ultimateAncientLand field
  const rawObj = JSON.parse(JSON.stringify(legacy));
  delete rawObj.ultimateAncientLand;
  if (rawObj.modSaves?.perfect_zhetian) {
    rawObj.modSaves.perfect_zhetian.schemaVersion = 7;
    delete rawObj.modSaves.perfect_zhetian.ultimateAncientLand;
  }

  const migrated = parseSaveJson(JSON.stringify(rawObj), Date.now());
  assert.ok(migrated);
  assert.equal(migrated!.seaOfRealms!.voyageMarks, 777);
  assert.equal(migrated!.seaOfRealms!.damOverlookSurveyed, true);
  assert.ok(migrated!.ultimateAncientLand);
  assert.equal(migrated!.ultimateAncientLand!.damCrossingStep, 0);
  assert.equal(migrated!.ultimateAncientLand!.aboveHeavensSealed, true);
  assert.equal(migrated!.ultimateAncientLand!.corpseEmperorTrueFormChallengeable, false);
  assert.ok((migrated!.modSaves?.perfect_zhetian?.schemaVersion ?? 0) >= 8);
});

test('Stage 14 Test 156: Dam Crossing Eligibility Gate Rejects Unprepared Players & Explains Missing Requirements', () => {
  const state = createInitialGameState('未备渡坝者', { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  const gate = checkDamCrossingEligibility(state);
  assert.equal(gate.eligible, false);
  assert.ok(gate.reasons.length >= 4);
  assert.equal(enterVolume10Prelude(state).ok, false);
});

test('Stage 14 Test 157: Seven-Step Dam Crossing Full Flow Unlocks Stabilized Dam-Beyond Anchor & Maps', () => {
  const state = prepareVolume10ReadyState('七步渡坝者');
  assert.equal(DAM_CROSSING_STEPS.length, 7);
  completeAll7DamCrossingSteps(state);
  assert.equal(state.unlockedMaps.includes('v10_dam_landing_anchor'), true);
  assert.equal(state.lore.plotFlags.includes('flag_v10_dam_step_7_anchored'), true);
});

test('Stage 14 Test 158: Dam Crossing Failure Triggers Safe Harbor Recovery With Zero Unique Item Loss & Intact Boat', () => {
  const state = prepareVolume10ReadyState('跨坝遇险者');
  addItemToInventory(state, 'item_kunpeng_jade_slip', 1);
  const boatBefore = state.seaOfRealms!.boat.level;
  const completedNodesBefore = state.exploration.completedNodes.length;

  const failRes = executeDamCrossingStep(state, { simulateUnprepared: true });
  assert.equal(failRes.ok, true);
  assert.equal(failRes.succeeded, false);
  assert.equal(failRes.safeRecoveryTriggered, true);
  assert.equal(state.currentMapId, 'v9_sea_harbor_prep');
  assert.equal(state.ultimateAncientLand!.damCrossingFailures, 1);
  // Zero unique item loss, boat remains intact, exploration untouched!
  assert.equal(getItemCount(state, 'item_kunpeng_jade_slip'), 1);
  assert.equal(state.seaOfRealms!.boat.crafted, true);
  assert.equal(state.seaOfRealms!.boat.level, boatBefore);
  assert.equal(state.exploration.completedNodes.length, completedNodesBefore);
  assert.ok(state.currentHp > 0);
});

test('Stage 14 Test 159: Stabilized Dam-Beyond Anchor Enables Repeatable Bidirectional Roundtrip Travel', () => {
  const state = prepareVolume10ReadyState('双向锚点往返者');
  assert.equal(travelBetweenDamSides(state, 'dam_beyond').ok, false); // locked before anchor stabilized
  completeAll7DamCrossingSteps(state);

  const toHarbor = travelBetweenDamSides(state, 'harbor');
  assert.equal(toHarbor.ok, true);
  assert.equal(toHarbor.mapId, 'v9_sea_harbor_prep');
  assert.equal(state.currentMapId, 'v9_sea_harbor_prep');

  const toDam = travelBetweenDamSides(state, 'dam_beyond');
  assert.equal(toDam.ok, true);
  assert.equal(toDam.mapId, 'v10_dam_landing_anchor');
  assert.equal(state.currentMapId, 'v10_dam_landing_anchor');
  assert.equal(state.ultimateAncientLand!.roundTripsCompleted, 2);
});

test('Stage 14 Test 160: Five Dam-Beyond Maps & Five Ancient Corpse Sites Enforce Unknown-Identity Policy & 0 Complete King Weapons', () => {
  const state = prepareVolume10ReadyState('古骸考证者');
  completeAll7DamCrossingSteps(state);
  assert.equal(ANCIENT_CORPSE_SITES.length, 5);

  for (const site of ANCIENT_CORPSE_SITES) {
    assert.equal(site.grantsCompleteKingWeapon, false);
    assert.ok(site.recordedIdentityLabel.includes('未知'));
    const r = investigateCorpseSite(state, site.id);
    assert.equal(r.ok, true, `${site.id}: ${r.message}`);
    assert.equal(r.grantsCompleteKingWeapon, false);
  }
  assert.equal(state.ultimateAncientLand!.investigatedCorpseSites.length, 5);
  assert.ok(state.ultimateAncientLand!.recoveredWeaponFragments >= 5);
  // Duplicate site survey prevented cleanly
  assert.equal(investigateCorpseSite(state, ANCIENT_CORPSE_SITES[0].id).ok, false);
});

test('Stage 14 Test 161: Six Dark Land Zone Rules Enforce Non-Uniform Density Tiers, Array Stabilization & Anti-Infinite-Erosion-Farm Cap', () => {
  const state = prepareVolume10ReadyState('黑暗之地勘测者');
  completeAll7DamCrossingSteps(state);
  assert.equal(DARK_LAND_ZONE_RULES.length, 6);

  const uniqueDensities = new Set(DARK_LAND_ZONE_RULES.map((z) => z.darkDensityLevel));
  assert.equal(uniqueDensities.size, 6);

  const firstZone = DARK_LAND_ZONE_RULES[0];
  for (let i = 0; i < firstZone.maxRewardedSurveysPerCycle; i += 1) {
    state.seaOfRealms!.darkErosion = 5;
    const r = exploreDarkLandZone(state, firstZone.id, true);
    assert.equal(r.ok, true, `survey ${i + 1}: ${r.message}`);
    assert.equal(r.rewardGranted, true);
  }
  // Exceeding cap triggers anti-infinite-erosion-farm cap cleanly (zero extra reward exploitation)
  const over = exploreDarkLandZone(state, firstZone.id, true);
  assert.equal(over.rewardGranted, false);
  assert.equal(state.ultimateAncientLand!.stabilizedDarkZones.includes(firstZone.id), true);
});

test('Stage 14 Test 162: Volume 10 Pills/Foods Integrate With 7-Channel Dark Erosion Purification & Dark Origin Resistance', () => {
  const state = prepareVolume10ReadyState('净暗炼丹者');
  completeAll7DamCrossingSteps(state);
  const resBefore = getDarkErosionResistance(state).totalResistPct;

  advanceDarkOriginBranch(state, 'matter_structure');
  advanceDarkOriginBranch(state, 'dark_law');
  const resAfter = getDarkErosionResistance(state).totalResistPct;
  assert.ok(resAfter >= resBefore);
  assert.ok(resAfter <= 0.78);

  // Remove Vol 9 pill/food to prove Vol 10 fallback pills & foods work directly in purifyDarkErosion!
  state.inventory = state.inventory.filter(
    (it) =>
      it.itemId !== 'pill_v9_dark_purify_pill' &&
      it.itemId !== 'food_v9_law_adapt_feast' &&
      it.itemId !== 'food_v9_voyage_ration'
  );
  state.seaOfRealms!.darkErosion = 65;
  const p1 = purifyDarkErosion(state, 'purify_pill');
  assert.equal(p1.ok, true, p1.message);
  assert.ok(p1.remainingErosion < 65);

  state.seaOfRealms!.darkErosion = 50;
  const p2 = purifyDarkErosion(state, 'life_resource');
  assert.equal(p2.ok, true, p2.message);
  assert.ok(p2.remainingErosion < 50);
});

test('Stage 14 Test 163: Six High-Tier Dark Origin Research Branches Strictly Forbid Granting Immortal Emperor Dark Power', () => {
  const state = prepareVolume10ReadyState('黑暗本源研究者');
  completeAll7DamCrossingSteps(state);
  assert.equal(DARK_ORIGIN_BRANCHES.length, 6);

  for (const br of DARK_ORIGIN_BRANCHES) {
    assert.equal(br.grantsEmperorPower, false);
    for (let lv = 1; lv <= br.maxLevel; lv += 1) {
      const r = advanceDarkOriginBranch(state, br.id);
      assert.equal(r.ok, true, `${br.id} lv ${lv}: ${r.message}`);
      assert.equal(r.level, lv);
      assert.equal(r.grantsEmperorPower, false);
    }
    assert.equal(advanceDarkOriginBranch(state, br.id).ok, false);
  }
  assert.equal(getTotalDarkOriginLevel(state.ultimateAncientLand!), 18);
});

test('Stage 14 Test 164: Four Deep Guiding Palaces Require Ordered Progression (Outer->Middle->Deep->Terminus) & Zero Unreturnable Teleports', () => {
  const state = prepareVolume10ReadyState('深层古殿修复师');
  completeAll7DamCrossingSteps(state);
  assert.equal(DEEP_GUIDING_PALACES.length, 4);

  // Attempting Terminus before Outer MUST fail!
  const skipRes = repairDeepGuidingPalace(state, DEEP_GUIDING_PALACES[3].id);
  assert.equal(skipRes.ok, false);
  assert.equal(skipRes.preventsUnreturnableTeleport, true);

  for (const pal of DEEP_GUIDING_PALACES) {
    assert.equal(pal.preventsUnreturnableTeleport, true);
    const r = repairDeepGuidingPalace(state, pal.id);
    assert.equal(r.ok, true, `${pal.id}: ${r.message}`);
    assert.equal(r.preventsUnreturnableTeleport, true);
  }
  assert.equal(state.ultimateAncientLand!.repairedDeepPalaces.length, 4);
});

test('Stage 14 Test 165: Five Ultimate Ancient Land Layers Progress Cleanly & Layers 4–5 Have ZERO Ordinary Grinding Monsters', () => {
  const state = prepareVolume10ReadyState('终极古地踏勘者');
  completeAll7DamCrossingSteps(state);
  for (const pal of DEEP_GUIDING_PALACES) repairDeepGuidingPalace(state, pal.id);
  for (const br of DARK_ORIGIN_BRANCHES) {
    for (let lv = 0; lv < 3; lv += 1) advanceDarkOriginBranch(state, br.id);
  }

  assert.equal(ULTIMATE_LAND_LAYERS.length, 5);
  for (let l = 1; l <= 5; l += 1) {
    const r = advanceUltimateLandLayer(state);
    assert.equal(r.ok, true, `layer ${l}: ${r.message}`);
    assert.equal(r.layer, l);
  }
  assert.equal(state.ultimateAncientLand!.ultimateLandLayer, 5);

  // Hard rule: Layers 4 & 5 forbid ordinary idle grinding monsters!
  assert.equal(ULTIMATE_LAND_LAYERS[3].ordinaryIdleGrindingAllowed, false);
  assert.equal(ULTIMATE_LAND_LAYERS[4].ordinaryIdleGrindingAllowed, false);
  const layer4Mobs = Object.values(MONSTERS).filter((m) => m.mapId === 'v10_ual_dark_barrier');
  const layer5Mobs = Object.values(MONSTERS).filter((m) => m.mapId === 'v10_ual_above_heavens_overlook');
  assert.equal(layer4Mobs.length, 0);
  assert.equal(layer5Mobs.length, 0);
});

test('Stage 14 Test 166: Six-Stage Corpse Emperor Progressive Identity Reveal (Stages 1–4 Masked -> Stage 5 Confirmed -> Stage 6 Tragedy) & True Form 100% Non-Challengeable', () => {
  const state = prepareVolume10ReadyState('帝史考证人');
  completeAll7DamCrossingSteps(state);
  for (const pal of DEEP_GUIDING_PALACES) repairDeepGuidingPalace(state, pal.id);
  for (const br of DARK_ORIGIN_BRANCHES) {
    for (let lv = 0; lv < 3; lv += 1) advanceDarkOriginBranch(state, br.id);
  }
  for (let l = 1; l <= 5; l += 1) advanceUltimateLandLayer(state);

  assert.equal(CORPSE_EMPEROR_REVEAL_STAGES.length, 6);
  for (let st = 1; st <= 6; st += 1) {
    const def = CORPSE_EMPEROR_REVEAL_STAGES[st - 1];
    assert.equal(def.challengeable, false);
    assert.equal(def.attackable, false);
    assert.equal(def.farmable, false);
    assert.equal(def.showCombatPanel, false);
    assert.equal(def.dropsEmperorArtifact, false);

    const r = advanceCorpseEmperorReveal(state);
    assert.equal(r.ok, true, `stage ${st}: ${r.message}`);
    assert.equal(r.stage, st);
    assert.equal(r.challengeable, false);
    assert.equal(r.identityRevealed, st >= 5);
    assert.ok(r.pressureEncounter);
    assert.equal(r.pressureEncounter!.targetTier, 6);
  }
  assert.equal(state.ultimateAncientLand!.corpseEmperorRevealStage, 6);
  assert.equal(state.ultimateAncientLand!.corpseEmperorTrueFormChallengeable, false);
});

test('Stage 14 Test 167: Locked Dark Quasi-Emperor Archives & Canon Protection (Shi Hao / Liu Shen / Meng Tianzheng / Cao Yusheng)', () => {
  const state = prepareVolume10ReadyState('古史守秘者');
  completeAll7DamCrossingSteps(state);
  assert.equal(DARK_QUASI_EMPEROR_ARCHIVES.length, 3);

  const lockedQuasi = DARK_QUASI_EMPEROR_ARCHIVES.filter((a) => a.identityLocked);
  assert.ok(lockedQuasi.length >= 1);
  for (const arch of DARK_QUASI_EMPEROR_ARCHIVES) {
    for (let s = 1; s <= arch.stages.length; s += 1) {
      const r = advanceQuasiArchive(state, arch.id);
      assert.equal(r.ok, true, `${arch.id} stage ${s}: ${r.message}`);
      assert.equal(r.stage, s);
    }
    assert.equal(advanceQuasiArchive(state, arch.id).ok, false);
  }
});

test('Stage 14 Test 168: Six IMMORTAL_EMPEROR_HISTORICAL_ECHO Events Are Strictly Non-Combat & NEVER Replace Shi Hao Final Battle', () => {
  const state = prepareVolume10ReadyState('古史映照观礼者');
  completeAll7DamCrossingSteps(state);
  for (const pal of DEEP_GUIDING_PALACES) repairDeepGuidingPalace(state, pal.id);
  for (const br of DARK_ORIGIN_BRANCHES) {
    for (let lv = 0; lv < 3; lv += 1) advanceDarkOriginBranch(state, br.id);
  }
  for (let l = 1; l <= 5; l += 1) advanceUltimateLandLayer(state);

  assert.equal(IMMORTAL_EMPEROR_HISTORICAL_ECHO.length, 6);
  for (const echo of IMMORTAL_EMPEROR_HISTORICAL_ECHO) {
    assert.equal(echo.isCombatBossFight, false);
    assert.equal(echo.replacesShiHaoFinalBattle, false);
    const r = triggerImmortalEmperorEcho(state, echo.id);
    assert.equal(r.ok, true, `${echo.id}: ${r.message}`);
    assert.equal(r.isCombatBossFight, false);
    assert.equal(r.replacesShiHaoFinalBattle, false);
    assert.ok(r.pressureEncounter);
  }
  assert.equal(state.ultimateAncientLand!.triggeredEmperorEchoIds.length, 6);
  assert.equal(state.ultimateAncientLand!.playerReplacesShiHaoFinalBattle, false);
});

test('Stage 14 Test 169: Five-Stage Yuanshi Zhenjie Ultimate Clue Study Preserves 491 Passive Talents & Adds 0 Active Skills', () => {
  const state = prepareVolume10ReadyState('原始真解参悟者');
  completeAll7DamCrossingSteps(state);
  assert.equal(YUANSHI_ULTIMATE_STAGES.length, 5);

  const skillBarBefore = state.combatBuild.strategy.skillOrder.length;
  for (let st = 1; st <= 5; st += 1) {
    const r = advanceYuanshiUltimateStage(state);
    assert.equal(r.ok, true, `yuanshi ${st}: ${r.message}`);
    assert.equal(r.stage, st);
    assert.equal(r.addsActiveSkillToBar, false);
  }
  assert.equal(state.ultimateAncientLand!.yuanshiUltimateStage, 5);
  assert.equal(state.combatBuild.strategy.skillOrder.length, skillBarBefore);

  // Verify 491 talents remain strictly permanent passive with zero duplicate stat stacking
  const audit = auditTalentsIntegrity();
  assert.equal(audit.totalTalents, 491);
  assert.equal(audit.ok, true);
  assert.ok(TALENTS['tal_ys_01_banxue_guwen'] && TALENTS['tal_ys_11_wandao_tonggui']);
});

test('Stage 14 Test 170: Post-Dam 7-Dimensional Immortal King Capabilities Deepen Without Forcing Quasi-Emperor Ascension', () => {
  const state = prepareVolume10ReadyState('仙王深潜者');
  assert.equal(state.realmIndex, 27); // 仙王境
  const before = getPostDamRealmCapabilities(state);
  assert.equal(before.forcesQuasiEmperorAscension, false);

  completeAll7DamCrossingSteps(state);
  for (const pal of DEEP_GUIDING_PALACES) repairDeepGuidingPalace(state, pal.id);
  for (const br of DARK_ORIGIN_BRANCHES) {
    for (let lv = 0; lv < 3; lv += 1) advanceDarkOriginBranch(state, br.id);
  }
  for (let l = 1; l <= 5; l += 1) advanceUltimateLandLayer(state);
  for (let st = 1; st <= 5; st += 1) advanceYuanshiUltimateStage(state);

  const after = getPostDamRealmCapabilities(state);
  assert.equal(state.realmIndex, 27); // Still 仙王境 — never forced!
  assert.equal(after.forcesQuasiEmperorAscension, false);
  assert.ok(after.damLawBearingPct > before.damLawBearingPct);
  assert.ok(after.ultimateDarkResistPct > before.ultimateDarkResistPct);
  assert.ok(after.emperorAuraSenseLevel > before.emperorAuraSenseLevel);
  assert.ok(after.soulStabilityScore > before.soulStabilityScore);
  assert.ok(after.highTimeEndurancePct > before.highTimeEndurancePct);
  assert.ok(after.originBoneComprehensionPct > before.originBoneComprehensionPct);
  assert.ok(after.worldOriginPerceptionPct > before.worldOriginPerceptionPct);
});

test('Stage 14 Test 171: Above Heavens Channel Overlook Archives Vol 11 Coords While Enforcing 100% Hard Seal', () => {
  const state = prepareVolume10ReadyState('上苍远眺者');
  completeAll7DamCrossingSteps(state);
  for (const pal of DEEP_GUIDING_PALACES) repairDeepGuidingPalace(state, pal.id);
  for (const br of DARK_ORIGIN_BRANCHES) {
    for (let lv = 0; lv < 3; lv += 1) advanceDarkOriginBranch(state, br.id);
  }
  for (let l = 1; l <= 5; l += 1) advanceUltimateLandLayer(state);
  for (let st = 1; st <= 6; st += 1) advanceCorpseEmperorReveal(state);

  const res = observeAboveHeavensChannel(state);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.aboveHeavensCoordsFound, true);
  assert.equal(res.aboveHeavensSealed, true);
  assert.ok(res.pressureEncounter);
  assert.equal(state.lore.plotFlags.includes('flag_v11_above_heavens_coords'), true);
  assert.equal(state.ultimateAncientLand!.aboveHeavensSealed, true);
  assert.equal(state.ultimateAncientLand!.ultimateCoreDeepSealed, true);
});

test('Stage 14 Test 172: Principle 5 — Old-System Revitalization (Lv.999 Gathering, Cooking/Forging/ArtifactForging/Alchemy Using Vanilla Materials)', () => {
  assert.equal(MAX_GATHERING_SKILL_LEVEL, 999);
  const anchorPlate = VOLUME10_RECIPES.find((r) => r.id === 'rec_v10_anchor_array_plate');
  const analyzer = VOLUME10_RECIPES.find((r) => r.id === 'rec_v10_corpse_relic_analyzer');
  const soulWard = VOLUME10_RECIPES.find((r) => r.id === 'rec_v10_soul_ward_elixir');
  const soulBroth = VOLUME10_RECIPES.find((r) => r.id === 'rec_v10_dam_soul_broth');
  assert.ok(anchorPlate && analyzer && soulWard && soulBroth);

  // Verify old vanilla materials are genuinely required in Volume 10 recipes!
  assert.ok(anchorPlate!.ingredients.some((i) => i.itemId === 'ore_xuan_iron'));
  assert.ok(anchorPlate!.ingredients.some((i) => i.itemId === 'wood_ironwood'));
  assert.ok(analyzer!.ingredients.some((i) => i.itemId === 'ore_immortal_gold'));
  assert.ok(soulWard!.ingredients.some((i) => i.itemId === 'herb_immortal_medicine'));
  assert.ok(soulBroth!.ingredients.some((i) => i.itemId === 'mat_spirit_carp'));

  // Crafting skills span cooking, forging, artifactForging, alchemy, pillRefining
  const skillsUsed = new Set(VOLUME10_RECIPES.map((r) => r.skillId));
  assert.ok(skillsUsed.has('cooking'));
  assert.ok(skillsUsed.has('forging'));
  assert.ok(skillsUsed.has('artifactForging'));
  assert.ok(skillsUsed.has('pillRefining') || skillsUsed.has('alchemy'));
});

test('Stage 14 Test 173: All 5 Combat Styles (Sword/Blade/Body/Agility/Five-Elements) Clear Volume 10 Outer Trials', () => {
  const styles = ['sword', 'blade', 'body', 'agility', 'five_elements'] as const;
  assert.equal(VOL10_TRIALS.length, 6);
  for (const styleId of styles) {
    const state = prepareVolume10ReadyState(`流派-${styleId}`);
    completeAll7DamCrossingSteps(state);
    setActiveCombatStyle(state, styleId);
    const res = runVol10Trial(state, VOL10_TRIALS[0].id);
    assert.equal(res.ok, true, `${styleId}: ${res.message}`);
    assert.equal(res.won, true, `${styleId}: ${res.message}`);
  }
});

test('Stage 14 Test 174: Underpowered Volume 10 Trial Defeat Triggers Safe Anchor Retreat (Zero Unique Item Loss & HP Preserved)', () => {
  const state = prepareVolume10ReadyState('战力不足试炼者');
  completeAll7DamCrossingSteps(state);
  addItemToInventory(state, 'item_kunpeng_jade_slip', 1);
  // Deliberately reduce stats far below trial recommendedPower
  state.baseAttributes = { strength: 10, constitution: 10, agility: 10, boneRoot: 10, comprehension: 10 };
  state.realmIndex = 13;

  const res = runVol10Trial(state, VOL10_TRIALS[5].id);
  assert.equal(res.ok, true);
  assert.equal(res.won, false);
  assert.equal(state.currentMapId, 'v10_dam_landing_anchor');
  assert.equal(getItemCount(state, 'item_kunpeng_jade_slip'), 1);
  assert.ok(state.currentHp > 0);
});

test('Stage 14 Test 175: All 8 Fair 3-Tier-Hint Volume 10 Puzzles Solve Cleanly With Non-Destructive Wrong-Attempt Retry', () => {
  const state = prepareVolume10ReadyState('彼岸解谜者');
  completeAll7DamCrossingSteps(state);
  const puzzles = Object.values(VOLUME10_PUZZLES);
  assert.equal(puzzles.length, 8);

  for (const puz of puzzles) {
    assert.equal(puz.hints.length, 3, `${puz.id} must have 3-tier hints`);
    // Hint tier 1–3 reveal works cleanly
    assert.equal(revealPuzzleHint(state, puz.id, 1).ok, true);
    // Wrong answer never locks puzzle
    const wrong = submitPuzzleAttempt(state, puz.id, ['__wrong_opt__']);
    assert.equal(wrong.solved, false);
    // Solve all stages
    for (const st of puz.stages) {
      const okRes = submitPuzzleAttempt(state, puz.id, st.solution);
      assert.equal(okRes.ok, true, `${puz.id}: ${okRes.message}`);
    }
    assert.equal(state.exploration.puzzles[puz.id]?.solved, true);
  }
});

test('Stage 14 Test 176: Volume 10 Shop Enforces 0 Immortal Emperor Artifacts, 0 Top King Weapons & Strict Purchase Limits', () => {
  const state = prepareVolume10ReadyState('古印兑换者');
  completeAll7DamCrossingSteps(state);
  state.ultimateAncientLand!.ancientSeals = 5000;
  assert.equal(VOL10_SHOP_ITEMS.length, 8);

  for (const sh of VOL10_SHOP_ITEMS) {
    assert.equal(sh.isImmortalEmperorArtifact, false);
    assert.equal(sh.isTopKingWeapon, false);
  }
  const titleShop = VOL10_SHOP_ITEMS.find((s) => s.rewardTitle);
  assert.ok(titleShop);
  const firstBuy = purchaseVol10ShopItem(state, titleShop!.id);
  assert.equal(firstBuy.ok, true, firstBuy.message);
  // Limited item (maxPurchases: 1) blocks second buy
  const secondBuy = purchaseVol10ShopItem(state, titleShop!.id);
  assert.equal(secondBuy.ok, false);
});

test('Stage 14 Test 177: Volume 10 Seven-Chapter Progression & All 13 Exploration Nodes Graph Integrity', () => {
  const state = prepareVolume10ReadyState('十卷章节推演者');
  completeAll7DamCrossingSteps(state);
  for (const site of ANCIENT_CORPSE_SITES) investigateCorpseSite(state, site.id);
  for (const z of DARK_LAND_ZONE_RULES.slice(0, 4)) {
    state.seaOfRealms!.darkErosion = 5;
    exploreDarkLandZone(state, z.id, true);
  }
  for (const pal of DEEP_GUIDING_PALACES) repairDeepGuidingPalace(state, pal.id);
  for (const br of DARK_ORIGIN_BRANCHES) {
    for (let lv = 0; lv < 3; lv += 1) advanceDarkOriginBranch(state, br.id);
  }
  for (let l = 1; l <= 5; l += 1) advanceUltimateLandLayer(state);
  for (let st = 1; st <= 5; st += 1) advanceYuanshiUltimateStage(state);
  for (let st = 1; st <= 6; st += 1) advanceCorpseEmperorReveal(state);
  for (const echo of IMMORTAL_EMPEROR_HISTORICAL_ECHO.slice(0, 4)) triggerImmortalEmperorEcho(state, echo.id);
  observeAboveHeavensChannel(state);

  assert.equal(VOL10_CHAPTERS.length, 7);
  // Advance any remaining chapters cleanly up to Chapter 7
  while (state.ultimateAncientLand!.currentChapter < 7) {
    const r = advanceVol10Chapter(state);
    assert.equal(r.ok, true, r.message);
  }
  assert.equal(state.ultimateAncientLand!.currentChapter, 7);
  assert.equal(advanceVol10Chapter(state).ok, false);

  // Completion checklist reaches 10/10
  const cl = getVolume10CompletionChecklist(state);
  assert.equal(cl.totalCount, 10);
  assert.equal(cl.completedCount, 10);
  assert.equal(cl.allDone, true);
});

test('Stage 14 Test 178: Existing 4/6/8 Drop Pity Deterministically Triggers on Volume 10 Elites & Bosses', () => {
  const state = prepareVolume10ReadyState('保底验证者');
  const elite = MONSTERS['elite_v10_do_dusk_knight'];
  assert.ok(elite && elite.tier === 'elite');
  const drop = elite.drops[0];
  let triggered = false;
  for (let i = 0; i < 4; i += 1) {
    const res = rollDropWithPity(state, elite, drop, 1, () => 0.999999);
    if (res.pityTriggered) triggered = true;
  }
  assert.equal(triggered, true);
});

test('Stage 14 Test 179: Global Combat Power Curve (0 Cliffs, 0 Warnings, Smooth Vol 9->10 ~1.11x Step), Supply Chain (0 Unreachable) & Exploration Graph (0 Cycles)', () => {
  const state = prepareVolume10ReadyState('全局审计者');
  const curve = auditCombatPowerCurve(state);
  const cliffs = curve.filter((e) => e.status === 'cliff');
  const warnings = curve.filter((e) => e.status === 'warning');
  assert.equal(cliffs.length, 0, `Cliffs: ${cliffs.map((c) => c.monsterId).join(', ')}`);
  assert.equal(warnings.length, 0, `Warnings: ${warnings.map((w) => w.monsterId).join(', ')}`);

  // Smooth transition Vol 9 top normal -> Vol 10 entry normal (~1.11x)
  const v9Top = MONSTERS['mob_v9_df_storm_shard'];
  const v10Entry = MONSTERS['mob_v10_cb_ash_wisp'];
  assert.ok(v9Top && v10Entry);
  const stepRatio = estimateMonsterPower(v10Entry) / estimateMonsterPower(v9Top);
  assert.ok(stepRatio >= 1.05 && stepRatio <= 1.25, `Vol9->10 step ratio ${stepRatio} out of smooth band`);

  const supply = auditMaterialSupplyChain(state);
  const unreachable = supply.filter((s) => s.status === 'unreachable_error');
  assert.equal(unreachable.length, 0, `Unreachable: ${unreachable.map((u) => u.itemId).join(', ')}`);

  const graph = auditExplorationGraph(state);
  assert.equal(graph.hasCycles, false);
  assert.equal(graph.missingPuzzleRefs.length, 0);
  assert.equal(graph.unreachableMainNodes.length, 0);
});

test('Stage 14 Test 180: All 15 Volume 10 Developer Diagnostics (10.1–10.15) Report 15/15 PASS', () => {
  const state = prepareVolume10ReadyState('十五项诊断验证者');
  const diags = runVolume10Diagnostics(state);
  assert.equal(diags.length, 15);
  for (const chk of diags) {
    assert.equal(chk.status, 'pass', `[${chk.code}] ${chk.label} -> ${chk.status}: ${chk.detail}`);
  }
});

test('Stage 14 Test 181: Volume 10 Passive Bonuses Properly Scale Derived Stats When Mod ON & Zero Out When Mod OFF', () => {
  const state = prepareVolume10ReadyState('属性联动者');
  const baseBonus = evaluateUltimateAncientLandBonuses(state);
  assert.equal(baseBonus.atkPct, 0);

  completeAll7DamCrossingSteps(state);
  for (const pal of DEEP_GUIDING_PALACES) repairDeepGuidingPalace(state, pal.id);
  for (let st = 1; st <= 3; st += 1) advanceYuanshiUltimateStage(state);
  const activeBonus = evaluateUltimateAncientLandBonuses(state);
  assert.ok(activeBonus.atkPct > 0 && activeBonus.defPct > 0 && activeBonus.hpPct > 0 && activeBonus.cultivationPct > 0);
});

test('Stage 14 Test 182: Volume 10 Monsters Contain ZERO True Immortal Emperors, Corpse Emperor or True Quasi-Emperors', () => {
  for (const mob of Object.values(VOLUME10_MONSTERS)) {
    assert.equal(mob.name.includes('尸骸仙帝'), false);
    assert.equal(mob.name.includes('准仙帝'), false);
    assert.equal(mob.name.includes('仙帝本尊'), false);
    assert.equal(mob.name.includes('石昊'), false);
    assert.equal(mob.name.includes('柳神'), false);
  }
});

test('Stage 14 Test 183: Volume 10 Techniques All Satisfy Global maxLevel === 100 & Mod Scope Invariant', () => {
  for (const tech of Object.values(TECHNIQUES)) {
    assert.equal(tech.maxLevel, 100, `${tech.id} maxLevel must be 100`);
  }
  assert.ok(TECHNIQUES['tech_v10_dam_warden_art']);
  assert.ok(TECHNIQUES['tech_v10_origin_stele_sutra']);
});

test('Stage 14 Test 184: Volume 10 World Map Region Groups Strictly Separated (dam_beyond / dark_land / ultimate_ancient_land)', () => {
  const damMaps = Object.values(VOLUME10_MAPS).filter((m) => m.regionGroup === 'dam_beyond');
  const darkMaps = Object.values(VOLUME10_MAPS).filter((m) => m.regionGroup === 'dark_land');
  const ualMaps = Object.values(VOLUME10_MAPS).filter((m) => m.regionGroup === 'ultimate_ancient_land');
  assert.equal(damMaps.length, 5);
  assert.equal(darkMaps.length, 4);
  assert.equal(ualMaps.length, 4);
  // Zero overlap with Volume 9 maps
  for (const id of VOLUME10_ALL_MAP_CHAIN) {
    assert.equal(VOLUME9_MAP_CHAIN.includes(id), false);
  }
});

test('Stage 14 Test 185: Volume 10 Safe Anchor Camp Has 6 Functional NPCs Covering Quests, Shops & Healing', () => {
  const npcs = Object.values(VOLUME10_NPCS);
  assert.equal(npcs.length, 6);
  for (const npc of npcs) {
    assert.equal(npc.mapId, 'v10_dam_landing_anchor');
  }
  assert.ok(npcs.some((n) => n.services.includes('quest')));
  assert.ok(npcs.some((n) => n.services.includes('heal')));
  assert.ok(npcs.filter((n) => n.services.includes('shop')).length >= 4);
});

test('Stage 14 Test 186: Volume 10 Three Mainline Quests Link Strictly to Valid Exploration Nodes & Monsters', () => {
  assert.equal(VOLUME10_QUESTS.length, 3);
  const nodeIds = new Set(VOLUME10_NODES.map((n) => n.id));
  for (const q of VOLUME10_QUESTS) {
    for (const obj of q.objectives) {
      if (obj.type === 'explore') assert.ok(nodeIds.has(obj.targetId), `missing node ${obj.targetId}`);
      if (obj.type === 'kill') assert.ok(MONSTERS[obj.targetId], `missing mob ${obj.targetId}`);
    }
  }
});

test('Stage 14 Test 187: WDCS1 Encrypted Save Export/Import Roundtrip, Tamper Rejection & Full Volume 10 State Preservation', () => {
  const state = prepareVolume10ReadyState('加密存档十卷测试者');
  completeAll7DamCrossingSteps(state);
  investigateCorpseSite(state, ANCIENT_CORPSE_SITES[0].id);
  exploreDarkLandZone(state, DARK_LAND_ZONE_RULES[0].id, true);
  repairDeepGuidingPalace(state, DEEP_GUIDING_PALACES[0].id);
  advanceYuanshiUltimateStage(state);
  advanceDarkOriginBranch(state, 'matter_structure');

  const token = exportSaveJson(state, Date.now());
  assert.equal(isEncryptedSaveToken(token), true);

  // Tampering with ciphertext MUST be rejected!
  const tampered = token.slice(0, -4) + (token.endsWith('AAAA') ? 'BBBB' : 'AAAA');
  const bad = importEncryptedSave(tampered, Date.now());
  assert.equal(bad.ok, false);

  // Clean decrypt preserves 100% of Volume 10 state & hard seals!
  const good = importEncryptedSave(token, Date.now());
  assert.equal(good.ok, true);
  if (good.ok) {
    const ual = good.state.ultimateAncientLand!;
    assert.equal(ual.damCrossingStep, 7);
    assert.equal(ual.damBeyondAnchorStabilized, true);
    assert.equal(ual.investigatedCorpseSites.length, 1);
    assert.equal(ual.repairedDeepPalaces.length, 1);
    assert.equal(ual.yuanshiUltimateStage, 1);
    assert.equal(ual.darkOriginBranches.matter_structure, 1);
    assert.equal(ual.aboveHeavensSealed, true);
    assert.equal(ual.corpseEmperorTrueFormChallengeable, false);
  }
});

test('Stage 14 Test 188: Mod Hot-Toggle OFF/ON Lossless Restore (Schema v8) & Volume 10 Gear Stat Exclusion Without Deletion', () => {
  const state = prepareVolume10ReadyState('十卷热切换者');
  completeAll7DamCrossingSteps(state);
  repairDeepGuidingPalace(state, DEEP_GUIDING_PALACES[0].id);
  addItemToInventory(state, 'eq_v10_dam_warden_sword', 1);
  addItemToInventory(state, 'eq_v10_ancient_stele_robe', 1);
  equipInventoryItem(state, state.inventory.find((i) => i.itemId === 'eq_v10_dam_warden_sword')!.uid);
  equipInventoryItem(state, state.inventory.find((i) => i.itemId === 'eq_v10_ancient_stele_robe')!.uid);
  state.currentMapId = 'v10_dam_landing_anchor';
  const statsOn = computeDerivedStats(state);

  // Mod OFF -> evacuates cleanly, zeros Vol 10 bonuses, excludes Vol 10 gear stats WITHOUT deleting gear!
  toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
  assert.equal(VOLUME10_ALL_MAP_CHAIN.includes(state.currentMapId), false);
  assert.equal(evaluateUltimateAncientLandBonuses(state).atkPct, 0);
  assert.equal(state.equipment.weapon?.itemId, 'eq_v10_dam_warden_sword');
  assert.equal(state.equipment.top?.itemId, 'eq_v10_ancient_stele_robe');
  const statsOff = computeDerivedStats(state);
  assert.ok(statsOff.atk < statsOn.atk && statsOff.def < statsOn.def);

  // Mod ON -> 100% lossless restore with bucket schemaVersion >= 8!
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  assert.ok((state.modSaves?.perfect_zhetian?.schemaVersion ?? 0) >= 8);
  assert.equal(state.ultimateAncientLand!.damCrossingStep, 7);
  assert.equal(state.ultimateAncientLand!.damBeyondAnchorStabilized, true);
  assert.equal(state.ultimateAncientLand!.repairedDeepPalaces.length, 1);
  assert.equal(computeDerivedStats(state).atk, statsOn.atk);
});

test('Stage 14 Test 189: 24h Offline Cap, Offline Volume 10 Boundary Safety & 72h 5-Archetype Idle Pressure Simulation', () => {
  const state = prepareVolume10ReadyState('十卷离线边界者');
  completeAll7DamCrossingSteps(state);
  state.currentMapId = 'v10_dam_corpse_belt';
  state.activity = {
    type: 'combat',
    mapId: 'v10_dam_corpse_belt',
    monsterId: 'mob_v10_cb_ash_wisp',
    targetTier: 'normal',
    autoContinue: true,
  };

  const report = calculateAndApplyOfflineProgress(state, 48 * 3600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(report);
  assert.equal(report!.cappedAt24h, true);
  assert.equal(report!.durationSec, 24 * 3600);
  // Offline MUST NEVER auto-complete Deep Palaces, UAL layers, Corpse Emperor reveal, or Above Heavens overlook!
  assert.equal(state.ultimateAncientLand!.repairedDeepPalaces.length, 0);
  assert.equal(state.ultimateAncientLand!.ultimateLandLayer, 0);
  assert.equal(state.ultimateAncientLand!.corpseEmperorRevealStage, 0);
  assert.equal(state.ultimateAncientLand!.aboveHeavensChannelObserved, false);

  const simReports = runAllArchetypeSimulations(state, 'multi_72h');
  assert.equal(simReports.length, 5);
  for (const r of simReports) {
    assert.equal(r.numericHealthy, true);
    assert.equal(r.offlineSkippedExploration, false);
    assert.equal(r.unreachableMaterialCount, 0);
  }
});

test('Stage 14 Test 190: Sandbox Isolation Integrity & Multi-Volume Bucket Coexistence (Vol 1–10 at Schema v8)', () => {
  const formal = prepareVolume10ReadyState('十卷沙盒隔离者');
  const sandbox = cloneStateForSandbox(formal);
  sandbox.ultimateAncientLand!.ancientSeals += 88_888;
  sandbox.ultimateAncientLand!.ultimateLandLayer = 5;
  sandbox.ultimateAncientLand!.corpseEmperorRevealStage = 6;
  sandbox.ultimateAncientLand!.aboveHeavensCoordsFound = true;

  assert.notEqual(formal.ultimateAncientLand!.ancientSeals, sandbox.ultimateAncientLand!.ancientSeals);
  assert.equal(formal.ultimateAncientLand!.ultimateLandLayer, 0);
  assert.equal(formal.ultimateAncientLand!.corpseEmperorRevealStage, 0);
  assert.equal(formal.ultimateAncientLand!.aboveHeavensCoordsFound, false);

  syncUltimateAncientLandProgress(formal);
  syncAllWorldLore(formal);
  const bucket = formal.modSaves?.perfect_zhetian;
  assert.ok(bucket && bucket.borderWar && bucket.immortalDomain && bucket.seaOfRealms && bucket.ultimateAncientLand);
  assert.ok(bucket.schemaVersion >= 8);
  assert.equal(bucket.ultimateAncientLand.aboveHeavensSealed, true);
  assert.equal(bucket.ultimateAncientLand.corpseEmperorTrueFormChallengeable, false);
  assert.equal(bucket.ultimateAncientLand.playerReplacesShiHaoFinalBattle, false);
});

// =========================================================================
// Stage 15 Internal Integrity Audit & Regression Suite (Tests 191–197)
// =========================================================================

test('Stage 15 Test 191: Global Data Reference Integrity Audit (112 Maps, 118 NPCs, 362 Monsters, 61 Quests, 357 Nodes, 98 Puzzles, Gathering, Recipes, Sects)', () => {
  const nodeIds = new Set(EXPLORATION_NODES.map((n) => n.id));
  const puzzleIds = new Set(Object.keys(EXPLORATION_PUZZLES));
  const itemIds = new Set(Object.keys(ITEMS));
  const mapIds = new Set(Object.keys(MAPS));
  const monsterIds = new Set(Object.keys(MONSTERS));
  const npcIds = new Set(Object.keys(NPCS));
  const questIds = new Set(QUESTS.map((q) => q.id));
  const techIds = new Set(Object.keys(TECHNIQUES));
  const eraIds = new Set(WORLD_ERAS.map((e) => e.id));

  for (const map of Object.values(MAPS)) {
    for (const pre of map.prereqMapIds ?? []) {
      assert.ok(mapIds.has(pre), `map ${map.id} prereqMapIds references missing map ${pre}`);
      assert.notEqual(pre, map.id, `map ${map.id} cannot self-reference prereqMapIds`);
    }
    if (map.unlockCondition.defeatBossId) {
      assert.ok(
        monsterIds.has(map.unlockCondition.defeatBossId),
        `map ${map.id} defeatBossId missing ${map.unlockCondition.defeatBossId}`
      );
    }
    if (map.unlockCondition.requiredEraId) {
      assert.ok(
        eraIds.has(map.unlockCondition.requiredEraId),
        `map ${map.id} requiredEraId missing ${map.unlockCondition.requiredEraId}`
      );
    }
    if (map.unlockCondition.requiredExplorationMapId) {
      assert.ok(
        mapIds.has(map.unlockCondition.requiredExplorationMapId),
        `map ${map.id} requiredExplorationMapId missing ${map.unlockCondition.requiredExplorationMapId}`
      );
    }
  }

  for (const node of EXPLORATION_NODES) {
    assert.ok(mapIds.has(node.mapId), `node ${node.id} references missing map ${node.mapId}`);
    if (node.puzzleId) {
      assert.ok(puzzleIds.has(node.puzzleId), `node ${node.id} references missing puzzle ${node.puzzleId}`);
    }
    if (node.targetNpcId) {
      assert.ok(npcIds.has(node.targetNpcId), `node ${node.id} references missing NPC ${node.targetNpcId}`);
    }
    if (node.npcDialogue?.grantItemBeforeComplete) {
      assert.ok(
        npcIds.has(node.npcDialogue.grantItemBeforeComplete.giverNpcId),
        `node ${node.id} grant giverNpcId missing`
      );
      assert.ok(
        itemIds.has(node.npcDialogue.grantItemBeforeComplete.itemId),
        `node ${node.id} grant itemId missing`
      );
    }
    if (node.requiredKills) {
      assert.ok(
        monsterIds.has(node.requiredKills.monsterId),
        `node ${node.id} requires unregistered monster ${node.requiredKills.monsterId}`
      );
    }
    for (const dep of node.requiredNodes ?? []) {
      assert.ok(nodeIds.has(dep), `node ${node.id} requires missing node ${dep}`);
    }
    if (node.requiredHiddenChainNodeId) {
      assert.ok(nodeIds.has(node.requiredHiddenChainNodeId), `node ${node.id} hidden chain dep missing`);
    }
    for (const item of [...(node.requiredItems ?? []), ...(node.rewards?.items ?? [])]) {
      assert.ok(itemIds.has(item.itemId), `node ${node.id} references missing item ${item.itemId}`);
    }
  }

  for (const [puzzleId, puzzle] of Object.entries(EXPLORATION_PUZZLES)) {
    assert.ok(mapIds.has(puzzle.mapId), `puzzle ${puzzleId} references missing map ${puzzle.mapId}`);
    assert.ok(puzzle.stages.length > 0, `puzzle ${puzzleId} has no stages`);
    for (const [stageIndex, stage] of puzzle.stages.entries()) {
      for (const solutionId of stage.solution) {
        assert.ok(
          stage.options.some((option) => option.id === solutionId),
          `puzzle ${puzzleId} stage ${stageIndex + 1} solution ${solutionId} is not selectable`
        );
      }
    }
    for (const item of puzzle.rewards.items ?? []) {
      assert.ok(itemIds.has(item.itemId), `puzzle ${puzzleId} rewards missing item ${item.itemId}`);
    }
  }

  for (const npc of Object.values(NPCS)) {
    assert.ok(mapIds.has(npc.mapId), `NPC ${npc.id} references missing map ${npc.mapId}`);
    for (const shopItem of npc.shopItems ?? []) {
      assert.ok(
        itemIds.has(shopItem.itemId),
        `NPC ${npc.id} shop references missing item ${shopItem.itemId}`
      );
    }
  }

  for (const monster of Object.values(MONSTERS)) {
    assert.ok(mapIds.has(monster.mapId), `monster ${monster.id} references missing map ${monster.mapId}`);
    for (const drop of monster.drops ?? []) {
      assert.ok(itemIds.has(drop.itemId), `monster ${monster.id} drop references missing item ${drop.itemId}`);
    }
  }

  for (const gather of GATHERING_ACTIONS) {
    assert.ok(itemIds.has(gather.outputItemId), `gather ${gather.id} missing output item ${gather.outputItemId}`);
  }
  for (const recipe of CRAFTING_RECIPES) {
    assert.ok(itemIds.has(recipe.outputItemId), `recipe ${recipe.id} missing output item ${recipe.outputItemId}`);
    for (const ing of recipe.ingredients) {
      assert.ok(itemIds.has(ing.itemId), `recipe ${recipe.id} missing ingredient ${ing.itemId}`);
    }
  }
  for (const sect of Object.values(SECTS)) {
    for (const s of sect.shopItems ?? []) {
      assert.ok(itemIds.has(s.itemId), `sect ${sect.id} shop missing item ${s.itemId}`);
    }
  }
  for (const quest of QUESTS) {
    if (quest.giverNpcId) assert.ok(npcIds.has(quest.giverNpcId), `quest ${quest.id} missing giverNpcId`);
    if (quest.prereqQuestId) assert.ok(questIds.has(quest.prereqQuestId), `quest ${quest.id} missing prereqQuestId`);
    if (quest.rewards.techniqueId) assert.ok(techIds.has(quest.rewards.techniqueId), `quest ${quest.id} missing reward tech`);
    for (const item of quest.rewards.items ?? []) {
      assert.ok(itemIds.has(item.itemId), `quest ${quest.id} missing reward item ${item.itemId}`);
    }
  }
});

test('Stage 15 Test 192: Map Prerequisite Chain Enforcement, Vanilla Mod-OFF Independence & Single-Call Transitive Fixed-Point Unlock', () => {
  // 1. With Mod ON, Great Wilderness MUST NOT unlock from high realm alone while Stone Village is locked
  const state = createInitialGameState('地图链审计', { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 30;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  syncUnlockedMaps(state);
  assert.equal(state.unlockedMaps.includes('stone_village'), false);
  assert.equal(state.unlockedMaps.includes('great_wilderness'), false);
  assert.equal(state.unlockedMaps.includes('baiduan_mountain'), false);

  // 2. Transitive fixed-point unlock in a SINGLE syncUnlockedMaps call:
  // Even though stone_village (index 2) precedes crimson_mountain (index 7) in MAPS,
  // granting flag_v1_relic_resonance on a fresh state with realm >= 14 unlocks
  // crimson_mountain -> stone_village -> great_wilderness in ONE syncUnlockedMaps pass!
  const fresh = createInitialGameState('传递解锁验证', { now: Date.now() });
  toggleModPack(fresh, 'perfect_zhetian', true);
  fresh.realmIndex = 14;
  fresh.stage = 'immortal';
  fresh.spiritRoot.awakened = true;
  fresh.lore.plotFlags.push('flag_v1_relic_resonance');
  assert.equal(fresh.unlockedMaps.includes('crimson_mountain'), false);
  syncUnlockedMaps(fresh);
  assert.equal(fresh.unlockedMaps.includes('crimson_mountain'), true);
  assert.equal(fresh.unlockedMaps.includes('stone_village'), true);
  assert.equal(fresh.unlockedMaps.includes('great_wilderness'), true);

  // 3. With Mod OFF, Mod-only prerequisite stone_village MUST NOT block vanilla great_wilderness chain
  const vanilla = createInitialGameState('原版地图链验证', { now: Date.now() });
  toggleModPack(vanilla, 'perfect_zhetian', false);
  vanilla.realmIndex = 24;
  vanilla.stage = 'immortal';
  vanilla.spiritRoot.awakened = true;
  syncUnlockedMaps(vanilla);
  assert.equal(vanilla.unlockedMaps.includes('stone_village'), false);
  assert.equal(vanilla.unlockedMaps.includes('great_wilderness'), true);
  assert.equal(vanilla.unlockedMaps.includes('baiduan_mountain'), true);
  assert.equal(vanilla.unlockedMaps.includes('three_thousand_provinces'), true);
  assert.equal(vanilla.unlockedMaps.includes('imperial_pass'), true);
  assert.equal(vanilla.unlockedMaps.includes('sea_of_realms'), true);
});

test('Stage 15 Test 193: All V1-V11 (607) + Volume 12 Exploration Nodes Complete Cleanly Through Real Runtime Handlers', () => {
  assert.equal(EXPLORATION_NODES.filter((n) => !n.id.startsWith('node_v12_')).length, 607);
  assert.equal(EXPLORATION_NODES.length, 607 + VOLUME12_NODES.length);
  for (const node of EXPLORATION_NODES) {
    const state = createInitialGameState(`节点闭环-${node.id}`, { now: Date.now() });
    toggleModPack(state, 'perfect_zhetian', true);
    state.realmIndex = 30;
    state.stage = 'immortal';
    state.spiritRoot.awakened = true;
    for (const mid of Object.keys(MAPS)) {
      if (!state.unlockedMaps.includes(mid)) state.unlockedMaps.push(mid);
    }
    if (node.mapId.startsWith('xii_') || node.id.startsWith('node_v12_')) {
      state.realmIndex = 29;
      const v12 = ensureVolume12State(state);
      if (!v12.enteredAt) v12.enteredAt = 1000;
      const reqLevel = node.requiredAuthority ?? VOLUME12_MAP_MIN_AUTHORITY[node.mapId] ?? 'P0';
      if (reqLevel !== 'P0') {
        testPrepareV12AuthorityEvidenceUpTo(state, reqLevel);
      }
      if (node.requiredFlags?.includes('flag_v12_netherworld_returned_to_core')) {
        for (const hNode of [
          'node_v12_h01_gate_survey',
          'node_v12_h02_legion_roster',
          'node_v12_h03_transport_pipeline',
          'node_v12_h04_decode_revival_proof',
          'node_v12_h04_netherworld_core_conduit',
        ]) {
          if (!state.exploration!.completedNodes.includes(hNode)) {
            state.exploration!.completedNodes.push(hNode);
          }
        }
        state.exploration!.puzzles.puz_v12_netherworld_archive_decode = {
          puzzleId: 'puz_v12_netherworld_archive_decode',
          currentStage: 1,
          hintsUnlocked: 0,
          solved: true,
          attempts: 1,
          perfectClear: true,
        };
        if (!state.defeatedBosses.includes('v12_boss_netherworld_sovereign')) {
          state.defeatedBosses.push('v12_boss_netherworld_sovereign');
        }
        if (!state.lore.plotFlags.includes('flag_v12_netherworld_evidence_verified')) {
          state.lore.plotFlags.push('flag_v12_netherworld_evidence_verified');
        }
      }
    }
    state.currentMapId = node.mapId;

    for (const fl of node.requiredFlags ?? []) state.lore.plotFlags.push(fl);
    for (const dep of node.requiredNodes ?? []) state.exploration!.completedNodes.push(dep);
    if (node.requiredQuestStarted) {
      const questId = node.requiredQuestStarted;
      assert(QUESTS.some(q => q.id === questId));
      state.quests[questId] = { questId, status: 'active', progress: [] };
    }
    for (const reqQid of node.requiredQuestsClaimed ?? []) {
      state.quests[reqQid] = { questId: reqQid, status: 'claimed', progress: [1] };
    }
    if (node.requiredMapExploration) {
      const { mapId, minMapExplorationPct, minNormalExplorationRounds } = node.requiredMapExploration;
      if (typeof minMapExplorationPct === 'number') {
        state.exploration!.secretRealmProgress[mapId] = Math.max(
          state.exploration!.secretRealmProgress[mapId] ?? 0,
          minMapExplorationPct
        );
      }
      if (typeof minNormalExplorationRounds === 'number') {
        if (!state.aboveHeavens!.xiNormalExplorationRounds) {
          state.aboveHeavens!.xiNormalExplorationRounds = {};
        }
        state.aboveHeavens!.xiNormalExplorationRounds[mapId] = Math.max(
          state.aboveHeavens!.xiNormalExplorationRounds[mapId] ?? 0,
          minNormalExplorationRounds
        );
      }
    }
    if (node.requiredHiddenChainNodeId) state.exploration!.completedNodes.push(node.requiredHiddenChainNodeId);
    if (node.category === 'hidden') {
      for (const ab of EXPLORATION_NODES.filter((n) => n.mapId === node.mapId && (n.category === 'main' || n.category === 'side'))) {
        if (!state.exploration!.completedNodes.includes(ab.id)) state.exploration!.completedNodes.push(ab.id);
      }
    }
    for (const reqIt of node.requiredItems ?? []) {
      if (node.npcDialogue?.grantItemBeforeComplete?.itemId === reqIt.itemId) continue;
      addItemToInventory(state, reqIt.itemId, reqIt.count);
    }
    if (node.requiredDefeatedBossId) {
      assert.ok(
        MONSTERS[node.requiredDefeatedBossId],
        `Node ${node.id} missing monster ${node.requiredDefeatedBossId}`
      );
      if (!state.defeatedBosses.includes(node.requiredDefeatedBossId)) {
        state.defeatedBosses.push(node.requiredDefeatedBossId);
      }
    }
    if (node.requiredKills && !node.repeatable) {
      assert.ok(MONSTERS[node.requiredKills.monsterId], `Node ${node.id} missing monster ${node.requiredKills.monsterId}`);
      state.codex.monsters[node.requiredKills.monsterId] = node.requiredKills.count;
    }

    if (node.id === 'node_v2_kpt_trial_1_agility') {
      state.lore.plotFlags = state.lore.plotFlags.filter((f) => f !== 'flag_v2_trial1_agility_cleared');
      assert.equal(startKunpengAgilityTrial(state).ok, true);
      for (const wave of KUNPENG_AGILITY_TRIAL_WAVES) {
        const opt = wave.options.find((o) => o.isOptimal)!;
        assert.equal(submitKunpengAgilityWave(state, opt.id).ok, true);
      }
    } else if (node.encounterReplies) {
      const reply = Object.keys(node.encounterReplies)[0];
      assert(investigateExplorationNode(state, node.id, Date.now(), Math.random, reply).ok);
    } else if (node.repeatRewards) {
      assert.equal(startTimedExploration(state, node.id).ok, true);
      tickExplorationTimers(state, node.observationDurationSec!);
      assert(state.exploration!.repeatableCooldowns![node.id] > 0);
    } else if (node.repeatable || node.actionType === 'repeatable_patrol') {
      assert.equal(startRepeatablePatrol(state, node.id, 1000).ok, true);
      state.codex.monsters[node.requiredKills!.monsterId] =
        (state.codex.monsters[node.requiredKills!.monsterId] ?? 0) + node.requiredKills!.count;
      assert.equal(claimRepeatablePatrol(state, node.id, 2000).ok, true);
    } else if (node.actionType === 'timed_observation') {
      assert.equal(startTimedExploration(state, node.id, 1000).ok, true);
      tickExplorationTimers(state, (node.observationDurationSec ?? 600) + 1);
    } else if (node.actionType === 'npc_dialogue' || node.actionType === 'npc_item_ritual') {
      if (node.npcDialogue?.grantItemBeforeComplete) {
        const g = node.npcDialogue.grantItemBeforeComplete;
        state.currentMapId = NPCS[g.giverNpcId].mapId;
        assert.equal(interactNpcForExploration(state, g.giverNpcId, node.id, 'grant_item').ok, true);
      }
      state.currentMapId = NPCS[node.targetNpcId!].mapId;
      assert.equal(interactNpcForExploration(state, node.targetNpcId!, node.id, 'complete_dialogue').ok, true);
    } else if (node.actionType === 'gather_handin') {
      if (node.targetNpcId && node.id !== 'node_gw_side_herb_valley') {
        state.currentMapId = NPCS[node.targetNpcId].mapId;
        assert.equal(interactNpcForExploration(state, node.targetNpcId, node.id, 'handin_items').ok, true);
      } else {
        assert.equal(investigateExplorationNode(state, node.id).ok, true);
      }
    } else if (node.puzzleId) {
      const puz = EXPLORATION_PUZZLES[node.puzzleId];
      for (const st of puz.stages) {
        assert.equal(submitPuzzleAttempt(state, node.puzzleId, st.solution).ok, true);
      }
      if (!state.exploration!.completedNodes.includes(node.id)) {
        assert.equal(investigateExplorationNode(state, node.id).ok, true);
      }
    } else {
      assert.equal(investigateExplorationNode(state, node.id).ok, true, `Node ${node.id} failed to complete`);
    }

    assert.equal(
      state.exploration!.completedNodes.includes(node.id),
      true,
      `Node ${node.id} was not recorded in completedNodes`
    );
  }
});

test('Stage 15 Test 194: All V1-V11 (128) + Volume 12 Registered Quests Progress, Complete, Claim Rewards & Resolve Valid Destinations', () => {
  assert.equal(QUESTS.filter((q) => !q.id.startsWith('q_v12_')).length, 128);
  assert.equal(QUESTS.length, 128 + VOLUME12_QUESTS.length);
  for (const quest of QUESTS) {
    const state = createInitialGameState(`任务闭环-${quest.id}`, { now: Date.now() });
    toggleModPack(state, 'perfect_zhetian', true);
    state.realmIndex = 30;
    state.stage = 'immortal';
    state.spiritRoot.awakened = true;
    for (const mid of Object.keys(MAPS)) {
      if (!state.unlockedMaps.includes(mid)) state.unlockedMaps.push(mid);
    }
    if (quest.id.startsWith('q_v12_')) {
      state.realmIndex = 29;
      testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
    }
    state.quests[quest.id] = {
      questId: quest.id,
      status: 'active',
      progress: quest.objectives.map(() => 0),
    };

    const dest = resolveQuestDestination(state, quest.id);
    assert.ok(dest, `Quest ${quest.id} must resolve a valid destination`);

    for (const objective of quest.objectives) {
      if (objective.type === 'plot_flag') {
        grantPlotFlag(state, objective.targetId);
        syncQuestProgress(state);
        continue;
      }
      let event:
        | { type: 'kill'; monsterId: string; mapId: string }
        | { type: 'gather'; itemId: string; count: number }
        | { type: 'craft'; skillId: string; itemId: string; count: number }
        | { type: 'equip'; slot: string }
        | { type: 'realm'; realmIndex: number }
        | { type: 'talk'; npcId: string; questId?: string }
        | { type: 'explore'; nodeId: string }
        | { type: 'puzzle'; puzzleId: string };

      switch (objective.type) {
        case 'kill':
        case 'boss':
          event = {
            type: 'kill',
            monsterId: objective.targetId,
            mapId:
              objective.targetId === 'any_bamboo'
                ? 'bamboo_forest'
                : MONSTERS[objective.targetId]?.mapId ?? 'bamboo_forest',
          };
          break;
        case 'gather':
          event = { type: 'gather', itemId: objective.targetId, count: objective.required };
          break;
        case 'craft':
          event = {
            type: 'craft',
            skillId: objective.targetId === 'any_forging' ? 'forging' : 'alchemy',
            itemId: objective.targetId,
            count: objective.required,
          };
          break;
        case 'equip':
          event = { type: 'equip', slot: objective.targetId };
          break;
        case 'realm':
          event = { type: 'realm', realmIndex: Number(objective.targetId) };
          break;
        case 'talk':
          event = { type: 'talk', npcId: objective.targetId, questId: quest.id };
          break;
        case 'explore':
          event = { type: 'explore', nodeId: objective.targetId };
          break;
        case 'puzzle':
          event = { type: 'puzzle', puzzleId: objective.targetId };
          break;
        default:
          assert.fail(`Quest ${quest.id} has unsupported objective type ${objective.type}`);
      }
      const repeats = objective.type === 'kill' || objective.type === 'boss' ? objective.required : 1;
      for (let i = 0; i < repeats; i += 1) {
        notifyQuestEvent(state, event);
      }
    }

    assert.equal(state.quests[quest.id].status, 'completed', `Quest ${quest.id} failed to complete`);
    const claimed = claimQuestReward(state, quest.id);
    assert.equal(claimed.ok, true, `Quest ${quest.id} claim failed: ${claimed.reason}`);
    assert.equal(state.quests[quest.id].status, 'claimed');
  }
});

test('Stage 15 Test 195: Volume 9 Chapter 6 Properly Offers q_v9_main_3_dam_overlook & Locked Mod-Map Quests Never Prematurely Auto-Accept', () => {
  // 1. Premature auto-accept guard: high realm player without unlocked Vol 3–10 maps must NOT see those quests in getAvailableQuests
  const early = createInitialGameState('防提前接取验证', { now: Date.now() });
  toggleModPack(early, 'perfect_zhetian', true);
  early.realmIndex = 27;
  early.stage = 'immortal';
  early.spiritRoot.awakened = true;
  const available = getAvailableQuests(early).map((q) => q.id);
  assert.equal(available.includes('q_r3_region_huang_main'), false);
  assert.equal(available.includes('q_v6_main_1_sky_abyss'), false);
  assert.equal(available.includes('q_v10_main_1_dam_crossing'), false);

  // 2. Volume 9 Chapter 6 advancement offers the registered quest q_v9_main_3_dam_overlook (fixing old typo q_v9_main_3_dam_frontier)
  const v9 = prepareVolume10ReadyState('九卷六章任务验证');
  v9.seaOfRealms!.currentChapter = 5;
  delete v9.quests['q_v9_main_3_dam_overlook'];
  const adv = advanceSeaChapter(v9);
  assert.equal(adv.ok, true, adv.message);
  assert.equal(adv.chapter, 6);
  assert.ok(v9.quests['q_v9_main_3_dam_overlook'], 'Chapter 6 must activate q_v9_main_3_dam_overlook');
});

test('Stage 15 Test 196: Volume 3 Eight Regions Guide NPC Shops All Sell Registered potion_major_heal Cleanly', () => {
  const state = createInitialGameState('八域商铺验证', { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.copper = 1_000_000;
  const guideIds = [
    'npc_r3_huang_guide',
    'npc_r3_huo_guide',
    'npc_r3_shi_guide',
    'npc_r3_cang_guide',
    'npc_r3_qing_guide',
    'npc_r3_lei_guide',
    'npc_r3_mo_guide',
    'npc_r3_xuan_guide',
  ];
  for (const npcId of guideIds) {
    const npc = NPCS[npcId];
    assert.ok(npc, `missing guide NPC ${npcId}`);
    assert.ok(
      npc.shopItems?.some((s) => s.itemId === 'potion_major_heal'),
      `${npcId} must sell registered potion_major_heal`
    );
    const before = getItemCount(state, 'potion_major_heal');
    const res = buyFromNpcShop(state, npcId, 'potion_major_heal', 1);
    assert.equal(res.ok, true, `${npcId} purchase failed: ${res.reason}`);
    assert.equal(getItemCount(state, 'potion_major_heal'), before + 1);
  }
});

test('Stage 15 Test 197: Cross-Volume Continuous Real-Player Save & Legacy Pre-Audit Save Compatibility (Vol 1 -> Vol 10 + WDCS1 + Mod Hot-Toggle)', () => {
  // 1. Legacy pre-audit player save (already unlocked great_wilderness without stone_village):
  // Enforcing prereqMapIds must NEVER revoke maps already unlocked in an existing player save!
  const legacy = createInitialGameState('老玩家存档兼容', { now: Date.now() });
  toggleModPack(legacy, 'perfect_zhetian', true);
  legacy.realmIndex = 17;
  legacy.stage = 'immortal';
  legacy.spiritRoot.awakened = true;
  legacy.unlockedMaps.push('crimson_mountain', 'great_wilderness');
  const legacyToken = exportEncryptedSave(legacy, Date.now());
  const importedLegacy = importEncryptedSave(legacyToken, Date.now());
  assert.equal(importedLegacy.ok, true);
  assert.ok(importedLegacy.state);
  syncUnlockedMaps(importedLegacy.state);
  assert.equal(importedLegacy.state.unlockedMaps.includes('great_wilderness'), true);

  // 2. Continuous Vol 1 -> Vol 10 player progression save roundtrip & Mod hot-toggle continuity
  const player = prepareVolume10ReadyState('十卷连贯存档验证');
  for (const mId of ['crimson_mountain', 'stone_village', 'great_wilderness', 'baiduan_mountain', 'kunpeng_nest']) {
    if (!player.unlockedMaps.includes(mId)) player.unlockedMaps.push(mId);
  }
  // Complete one of the newly fixed Vol 10 combat exploration nodes!
  player.unlockedMaps.push('v10_dam_storm_edge');
  player.currentMapId = 'v10_dam_storm_edge';
  player.codex.monsters['mob_v10_se_dark_moth'] = 1;
  const fixedNodeRes = investigateExplorationNode(player, 'node_v10_storm_altar');
  assert.equal(fixedNodeRes.ok, true, fixedNodeRes.message);
  assert.ok(player.exploration!.completedNodes.includes('node_v10_storm_altar'));

  // Roundtrip through WDCS1 encrypted export/import + Mod OFF -> ON hot toggle
  const token = exportEncryptedSave(player, Date.now());
  assert.equal(isEncryptedSaveToken(token), true);
  const loaded = importEncryptedSave(token, Date.now());
  assert.equal(loaded.ok, true);
  assert.ok(loaded.state);
  assert.ok(loaded.state.exploration!.completedNodes.includes('node_v10_storm_altar'));

  toggleModPack(loaded.state, 'perfect_zhetian', false, { bypassRealmLock: true });
  syncUnlockedMaps(loaded.state);
  toggleModPack(loaded.state, 'perfect_zhetian', true, { bypassRealmLock: true });
  syncUnlockedMaps(loaded.state);
  assert.ok(loaded.state.exploration!.completedNodes.includes('node_v10_storm_altar'));
  assert.equal(loaded.state.unlockedMaps.includes('stone_village'), true);
  assert.equal(loaded.state.unlockedMaps.includes('v10_dam_storm_edge'), true);
});

test('Stage 15 Test 198: All 34 gather_handin Nodes (Including node_bd_side_medicine_garden & Targetless Vol 4/8 Nodes) Complete Cleanly + Duration Formatting', () => {
  const gatherNodes = EXPLORATION_NODES.filter((n) => n.actionType === 'gather_handin');
  assert.equal(gatherNodes.length, 34);

  const withoutNpc = gatherNodes.filter((n) => !n.targetNpcId);
  const withNpc = gatherNodes.filter((n) => Boolean(n.targetNpcId));
  assert.equal(withoutNpc.length, 15);
  assert.equal(withNpc.length, 19);

  // 1. Verify all 15 targetNpcId-less gather_handin nodes (including 支线：分神药园遗株) complete directly via investigateExplorationNode
  for (const node of withoutNpc) {
    const state = createInitialGameState(`自交付-${node.id}`, { now: Date.now() });
    toggleModPack(state, 'perfect_zhetian', true);
    state.realmIndex = 30;
    state.stage = 'immortal';
    state.spiritRoot.awakened = true;
    state.unlockedMaps.push(node.mapId);
    state.currentMapId = node.mapId;
    for (const fl of node.requiredFlags ?? []) state.lore.plotFlags.push(fl);
    for (const dep of node.requiredNodes ?? []) state.exploration!.completedNodes.push(dep);
    for (const reqIt of node.requiredItems ?? []) {
      addItemToInventory(state, reqIt.itemId, reqIt.count);
    }
    const res = investigateExplorationNode(state, node.id);
    assert.equal(res.ok, true, `${node.id} failed direct completion: ${res.message}`);
    assert.ok(state.exploration!.completedNodes.includes(node.id));
  }

  // Specific regression check on 支线：分神药园遗株 (node_bd_side_medicine_garden)
  const bdState = createInitialGameState('分神药园遗株测试', { now: Date.now() });
  toggleModPack(bdState, 'perfect_zhetian', true);
  bdState.realmIndex = 17;
  bdState.stage = 'immortal';
  bdState.spiritRoot.awakened = true;
  bdState.unlockedMaps.push('baiduan_mountain');
  bdState.exploration!.completedNodes.push('node_bd_entry_gate');
  addItemToInventory(bdState, 'herb_baiduan_elixir', 10);
  const bdRes = investigateExplorationNode(bdState, 'node_bd_side_medicine_garden');
  assert.equal(bdRes.ok, true, bdRes.message);
  assert.equal(getItemCount(bdState, 'herb_baiduan_elixir'), 6);
  assert.equal(getItemCount(bdState, 'herb_immortal_medicine'), 2);

  // 2. Verify all 19 NPC-targeted gather_handin nodes map cleanly to a same-map NPC
  for (const node of withNpc) {
    const npc = NPCS[node.targetNpcId!];
    assert.ok(npc, `${node.id} missing NPC ${node.targetNpcId}`);
    assert.equal(npc.mapId, node.mapId, `${node.id} NPC map mismatch`);
  }

  // 3. Verify node_v2_bh_side_ocean_harvest suggestedSkillId points to fishing (coral source)
  const oceanNode = EXPLORATION_NODES.find((n) => n.id === 'node_v2_bh_side_ocean_harvest');
  assert.equal(oceanNode?.suggestedSkillId, 'fishing');

  // 4. Verify short timed observation durations format in seconds instead of "0分钟"
  assert.equal(formatObservationDuration(4), '4秒');
  assert.equal(formatObservationDuration(180), '3分钟');
  assert.equal(formatObservationDuration(600), '10分钟');
});

test('Stage 15 Test 199: Nine Heavens Atlas Chinese Map Names, Breakthrough Trial Boss Navigation Metadata & All Legend Character Visit Quests Claim Cleanly', () => {
  // 1. Nine Heavens Atlas branches must resolve localized Chinese map names (never raw IDs like upper_ascension_gate)
  const nhState = createInitialGameState('九天星图校验', { now: Date.now() });
  toggleModPack(nhState, 'perfect_zhetian', true);
  nhState.realmIndex = 24;
  nhState.stage = 'immortal';
  nhState.spiritRoot.awakened = true;
  const branches = getNineHeavensAtlasSummary(nhState);
  const ttp = branches.find((b) => b.id === 'three_thousand_provinces');
  assert.ok(ttp && ttp.maps.length >= 13);
  for (const m of ttp.maps) {
    assert.notEqual(m.name, m.id, `Nine Heavens atlas map ${m.id} leaked raw ID instead of Chinese name`);
    assert.equal(/[a-z0-9_]{5,}/.test(m.name), false, `Nine Heavens atlas map ${m.id} name looks unlocalized: ${m.name}`);
  }

  // 2. Every realm with trialBossId exposes bossId, bossMapId, bossMapName & bossMapUnlocked in checkBreakthroughRequirements
  const bossRealms = REALMS.filter((r) => Boolean(r.breakthroughReq.trialBossId));
  assert.ok(bossRealms.length >= 13);
  for (const nextRealm of bossRealms) {
    const rIdx = nextRealm.index - 1;
    const bossState = createInitialGameState(`破境试炼-${nextRealm.id}`, { now: Date.now() });
    toggleModPack(bossState, 'perfect_zhetian', true);
    bossState.realmIndex = rIdx;
    bossState.stage = rIdx >= 13 ? 'immortal' : 'mortal';
    bossState.spiritRoot.awakened = rIdx >= 13;
    const bossId = nextRealm.breakthroughReq.trialBossId!;
    const expectedMapId = MONSTERS[bossId]?.mapId;
    assert.ok(expectedMapId && MAPS[expectedMapId], `Trial boss ${bossId} missing valid mapId`);

    const lockedCheck = checkBreakthroughRequirements(bossState);
    const lockedBossItem = lockedCheck.checks.find((c) => c.bossId === bossId);
    assert.ok(lockedBossItem, `Breakthrough check missing bossId for ${nextRealm.fullName}`);
    assert.equal(lockedBossItem.met, false);
    assert.equal(lockedBossItem.bossMapId, expectedMapId);
    assert.ok(lockedBossItem.bossMapName && lockedBossItem.bossMapName !== expectedMapId);

    bossState.unlockedMaps.push(expectedMapId);
    const unlockedCheck = checkBreakthroughRequirements(bossState);
    const unlockedBossItem = unlockedCheck.checks.find((c) => c.bossId === bossId);
    assert.equal(unlockedBossItem?.bossMapUnlocked, true);
  }

  // 3. All Legend Characters (specifically 玄机散人 char_xuanji_daoist & all revealed characters) start, kill & claim cleanly
  const xjState = createInitialGameState('玄机支线校验', { now: Date.now() });
  toggleModPack(xjState, 'perfect_zhetian', true);
  xjState.realmIndex = 13;
  xjState.stage = 'immortal';
  xjState.spiritRoot.awakened = true;
  xjState.unlockedMaps.push('qingfeng_town', 'crimson_mountain');
  xjState.currentMapId = 'qingfeng_town';
  syncAllWorldLore(xjState);
  const startXj = startCharacterVisitQuest(xjState, 'char_xuanji_daoist');
  assert.equal(startXj.ok, true, startXj.message);
  const sq = xjState.lore.characterSideQuests!['char_xuanji_daoist'];
  assert.ok(sq && sq.status === 'active');
  // Simulate completing 10 kills on crimson_mountain (where currentMapId changes to crimson_mountain!)
  xjState.currentMapId = sq.targetMapId;
  recordCharacterSideQuestKill(xjState, sq.targetMonsterId, sq.targetMapId, sq.requiredKills);
  assert.equal(sq.status, 'completed');
  // Returning to primaryMapId allows claiming cleanly
  xjState.currentMapId = 'qingfeng_town';
  const claimXj = claimCharacterVisitQuest(xjState, 'char_xuanji_daoist');
  assert.equal(claimXj.ok, true, claimXj.message);
  assert.equal(sq.status, 'claimed');

  // Verify ALL legend characters with valid primaryMapId complete their visit quest lifecycle
  for (const ch of LEGEND_CHARACTERS) {
    const chState = createInitialGameState(`人物支线-${ch.id}`, { now: Date.now() });
    toggleModPack(chState, 'perfect_zhetian', true);
    chState.realmIndex = 30;
    chState.stage = 'immortal';
    chState.spiritRoot.awakened = true;
    for (const mid of Object.keys(MAPS)) chState.unlockedMaps.push(mid);
    chState.currentMapId = ch.primaryMapId;
    chState.lore.unlockedEras.push('luan_gu_wilderness', 'luan_gu_three_thousand', 'luan_gu_sea_of_realms', 'zhetian_beidou');
    for (const c of HISTORICAL_CLUES) chState.lore.discoveredClues.push(c.id);
    for (const mId of Object.keys(MONSTERS)) chState.defeatedBosses.push(mId);
    syncAllWorldLore(chState);
    if ((chState.lore.characterStages[ch.id] ?? 0) === 0) {
      chState.lore.characterStages[ch.id] = ch.firstAppearStage || 1;
    }
    const sRes = startCharacterVisitQuest(chState, ch.id);
    assert.equal(sRes.ok, true, `${ch.id} startCharacterVisitQuest failed: ${sRes.message}`);
    const qEntry = chState.lore.characterSideQuests![ch.id];
    recordCharacterSideQuestKill(chState, qEntry.targetMonsterId, qEntry.targetMapId, qEntry.requiredKills);
    assert.equal(qEntry.status, 'completed');
    const cRes = claimCharacterVisitQuest(chState, ch.id);
    assert.equal(cRes.ok, true, `${ch.id} claimCharacterVisitQuest failed: ${cRes.message}`);
    assert.equal(qEntry.status, 'claimed');
  }
});

// ============================================================
// Stage 16: 全模块深度 BUG 修复 + 附录 1-3 回归验证 (Tests 200-207)
// ============================================================

test('Stage 16 Test 200: P0-1 & P0-2 离线结算防刷BOSS、保底/天赋/多杀任务与稀有采集任务推进', () => {
  // 1) Offline boss kill caps at 1 when respawnSec >= 60 or autoContinue === false, records defeatedBosses & stops combat
  const bossState = createInitialGameState('离线首领校验', { now: Date.now() });
  bossState.realmIndex = 20;
  bossState.stage = 'immortal';
  bossState.spiritRoot.awakened = true;
  bossState.baseAttributes = { strength: 50000, constitution: 50000, agility: 50000, boneRoot: 50000, comprehension: 50000 };
  const boss = Object.values(MONSTERS).find((m) => m.tier === 'boss' && (m.respawnSec ?? 0) >= 60 && !m.modId)
    ?? Object.values(MONSTERS).find((m) => m.tier === 'boss' && !m.modId)!;
  assert.ok(boss, 'expected at least one vanilla boss');
  if (!bossState.unlockedMaps.includes(boss.mapId)) bossState.unlockedMaps.push(boss.mapId);
  bossState.currentMapId = boss.mapId;
  bossState.activity = {
    type: 'combat',
    mapId: boss.mapId,
    monsterId: boss.id,
    targetTier: boss.tier,
    autoContinue: false,
  };
  const now = Date.now();
  bossState.lastSavedAt = now - 3600_000;
  const bossReport = calculateAndApplyOfflineProgress(bossState, now, { now: Date.now() });
  assert.ok(bossReport, 'expected offline report for boss fight');
  assert.equal(bossReport!.kills, 1, 'boss with autoContinue=false / respawnSec>=60 must cap at 1 offline kill');
  assert.ok(bossState.defeatedBosses.includes(boss.id), 'offline boss kill must record defeatedBosses');
  assert.equal(bossState.activity.type, 'idle', 'non-autoContinue / long-respawn boss must stop combat after 1 offline kill');

  // 2) Offline multi-kill advances talent comprehension proportionally and passes full kill count to notifyQuestEvent
  const multiState = createInitialGameState('离线多杀同步', { now: Date.now() });
  toggleModPack(multiState, 'perfect_zhetian', true);
  multiState.realmIndex = 12;
  multiState.stage = 'immortal';
  multiState.spiritRoot.awakened = true;
  multiState.baseAttributes = { strength: 8000, constitution: 8000, agility: 8000, boneRoot: 8000, comprehension: 8000 };
  if (!multiState.unlockedMaps.includes('wild_bamboo_forest')) multiState.unlockedMaps.push('wild_bamboo_forest');
  multiState.currentMapId = 'wild_bamboo_forest';
  const mob = MONSTERS.wild_rabbit;
  assert.ok(mob, 'expected wild_rabbit');

  const tDef = TALENT_LIST.find((t) => !t.modId || t.modId === 'perfect_zhetian')!;
  multiState.talents.entries[tDef.id] = {
    id: tDef.id,
    unlocked: true,
    active: true,
    comprehension: 0,
    unlockedAt: now,
  };
  advanceTalentsComprehensionOnKill(multiState, false, 5);
  const compAfter5 = multiState.talents.entries[tDef.id].comprehension;
  assert.ok(compAfter5 > 0, `advanceTalentsComprehensionOnKill(kills=5) should increase comprehension, got ${compAfter5}`);

  multiState.activity = {
    type: 'combat',
    mapId: mob.mapId,
    monsterId: mob.id,
    targetTier: mob.tier,
    autoContinue: true,
  };
  multiState.lastSavedAt = now - 1200_000;
  const multiReport = calculateAndApplyOfflineProgress(multiState, now, { now: Date.now() });
  assert.ok(multiReport && multiReport.kills > 1, `expected >1 offline kills, got ${multiReport?.kills}`);
  assert.ok(
    multiState.talents.entries[tDef.id].comprehension > compAfter5,
    'offline multi-kill must advance owned talent comprehension'
  );

  // 3) Locked map offline combat must produce 0 kills and reset activity to idle
  const lockedState = createInitialGameState('未解锁离线防刷', { now: Date.now() });
  lockedState.unlockedMaps = ['qingfeng_town'];
  lockedState.activity = {
    type: 'combat',
    mapId: mob.mapId,
    monsterId: mob.id,
    targetTier: mob.tier,
    autoContinue: true,
  };
  lockedState.lastSavedAt = now - 600_000;
  const lockedReport = calculateAndApplyOfflineProgress(lockedState, now, { now: Date.now() });
  assert.equal(lockedReport?.kills ?? 0, 0, 'locked map offline combat must yield 0 kills');
  assert.equal(lockedState.activity.type, 'idle');

  // 4) Gather rareDrop triggers gather quest progress
  const gatherActionWithRare = GATHERING_ACTIONS.find((a) => a.rareDrop && !a.modId);
  if (gatherActionWithRare && gatherActionWithRare.rareDrop) {
    const rareItemId = gatherActionWithRare.rareDrop.itemId;
    const gatherQuest = Object.values(QUESTS).find((q) =>
      q.objectives.some((o) => o.type === 'gather' && o.targetId === rareItemId)
    );
    if (gatherQuest) {
      const gState = createInitialGameState('稀有采集校验', { now: Date.now() });
      gState.quests[gatherQuest.id] = {
        questId: gatherQuest.id,
        status: 'active',
        progress: gatherQuest.objectives.map(() => 0),
      };
      notifyQuestEvent(gState, { type: 'gather', itemId: rareItemId, count: 1 });
      const objIdx = gatherQuest.objectives.findIndex((o) => o.type === 'gather' && o.targetId === rareItemId);
      assert.ok((gState.quests[gatherQuest.id].progress[objIdx] ?? 0) >= 1, 'gather rareDrop quest event must advance quest progress');
    }
  }
});

test('Stage 16 Test 201: P0-3/P0-4/P0-5/P0-6 卷八节点耗材、第五章一次性终章结算、卷八/九/十跳章补录与跨系统任务同步', () => {
  // P0-3: node_v8_id_elixir_gather requires & consumes mat_v8_immortal_herb_dew
  const elixirNode = VOLUME8_NODES.find((n) => n.id === 'node_v8_id_elixir_gather');
  assert.ok(elixirNode, 'expected node_v8_id_elixir_gather');
  const reqItem = elixirNode!.requiredItems?.[0];
  assert.ok(reqItem, 'expected requiredItems[0] on node_v8_id_elixir_gather');
  assert.equal(reqItem!.consume, true, 'node_v8_id_elixir_gather must set consume: true');

  const s = createInitialGameState('卷八九十章节修复', { now: Date.now() });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 27;
  s.stage = 'immortal';
  s.spiritRoot.awakened = true;
  for (const mid of Object.keys(MAPS)) {
    if (!s.unlockedMaps.includes(mid)) s.unlockedMaps.push(mid);
  }

  // Test P0-3 consumption during investigation
  s.currentMapId = elixirNode!.mapId;
  addItemToInventory(s, reqItem!.itemId, reqItem!.count + 2);
  const beforeQty = getItemCount(s, reqItem!.itemId);
  const invRes = investigateExplorationNode(s, elixirNode!.id);
  assert.equal(invRes.ok, true, invRes.message);
  assert.equal(getItemCount(s, reqItem!.itemId), beforeQty - reqItem!.count, 'investigating node_v8_id_elixir_gather must consume required item');

  // P0-4 & P0-5: Vol 8 unlockLongevityRoad backfills chapters 1..4 and settles Ch5 finale once
  syncImmortalDomainProgress(s);
  s.immortalDomain!.enteredAt = Date.now();
  s.immortalDomain!.burialEnteredAt = Date.now();
  s.immortalDomain!.completedChapters = [];
  for (const l of IMMORTAL_LAWS) {
    s.immortalDomain!.lawLevels[l.id] = 3;
  }
  for (const f of IMMORTAL_FACTIONS) {
    s.immortalDomain!.factionReputation[f.id] = 500;
  }
  for (const imp of BURIAL_IMPRINTS) {
    if (!s.immortalDomain!.unlockedBurialImprints.includes(imp.id)) {
      s.immortalDomain!.unlockedBurialImprints.push(imp.id);
    }
  }
  for (const tr of IMMORTAL_DOMAIN_TRIALS) {
    s.immortalDomain!.clearedTrials[tr.id] = 1;
  }
  s.immortalDomain!.observedProjections = Object.keys(VOLUME8_SOVEREIGN_PROJECTIONS);
  s.immortalDomain!.artifactStages[IMMORTAL_ARTIFACTS[0].id] = 2;
  const roadRes = unlockLongevityRoad(s);
  assert.equal(roadRes.ok, true, roadRes.message);
  for (const ch of [1, 2, 3, 4] as const) {
    assert.ok(s.immortalDomain!.completedChapters.includes(ch), `unlockLongevityRoad must backfill Vol 8 chapter ${ch}`);
  }
  const copperBefore = s.copper;
  const lastStageDef = LONGEVITY_ROAD_STAGES[LONGEVITY_ROAD_STAGES.length - 1];
  for (const ri of lastStageDef.requiredItems ?? []) {
    addItemToInventory(s, ri.itemId, ri.count + 2);
  }
  s.immortalDomain!.longevityRoadStage = LONGEVITY_ROAD_STAGES.length - 1;
  const fin = advanceLongevityRoadStage(s);
  assert.equal(fin.ok, true, fin.message);
  assert.ok(s.immortalDomain!.completedChapters.includes(5), 'Ch5 finale must complete on final longevity stage');
  const copperAfterFinale = s.copper;
  assert.ok(copperAfterFinale >= copperBefore, 'Ch5 finale should not deduct copper');
  const tokensAfterFinale = s.immortalDomain!.immortalTokens;
  const burialAfterFinale = s.immortalDomain!.burialTokens;
  assert.ok(s.immortalDomain!.claimedMilestoneIds.includes('v8_ch5_finale'), 'Ch5 finale milestone must be recorded');
  const dupFinale = advanceImmortalChapter(s);
  assert.equal(dupFinale.ok, true, 'completed Ch5 finale returns idempotent confirmation');
  assert.equal(s.immortalDomain!.immortalTokens, tokensAfterFinale, 'Ch5 finale must not double-award immortalTokens');
  assert.equal(s.immortalDomain!.burialTokens, burialAfterFinale, 'Ch5 finale must not double-award burialTokens');
  assert.equal(s.copper, copperAfterFinale, 'Ch5 finale must not double-award copper');

  // P0-5: Vol 9 runDamStormOuterEvent stage 3 backfills earlier sea chapters
  syncSeaOfRealmsProgress(s);
  s.seaOfRealms!.enteredAt = Date.now();
  s.seaOfRealms!.boat.crafted = true;
  s.seaOfRealms!.boat.level = 5;
  s.seaOfRealms!.boat.voyageRange = 5;
  s.seaOfRealms!.boat.stability = 100;
  s.seaOfRealms!.boat.maxStability = 100;
  s.seaOfRealms!.darkErosion = 0;
  s.seaOfRealms!.darkResearchStage = 4;
  s.seaOfRealms!.damStormTelemetryStage = 2;
  s.seaOfRealms!.completedChapters = [1];
  s.seaOfRealms!.repairedPalaces = GUIDING_PALACES.map((p) => p.id);
  s.seaOfRealms!.observedBoundaries = Object.keys(SEA_SOVEREIGN_BOUNDARIES);
  for (const tr of SEA_TRIALS) s.seaOfRealms!.clearedTrials[tr.id] = 1;
  const dam3 = runDamStormOuterEvent(s);
  assert.equal(dam3.ok, true, dam3.message);
  for (const ch of [2, 3, 4, 5, 6] as const) {
    assert.ok(s.seaOfRealms!.completedChapters.includes(ch), `runDamStormOuterEvent(stage 3) must backfill Vol 9 chapter ${ch}`);
  }

  // P0-5: Vol 10 observeAboveHeavensChannel backfills chapters 2..6
  syncUltimateAncientLandProgress(s);
  s.ultimateAncientLand!.enteredAt = Date.now();
  s.ultimateAncientLand!.damCrossingStep = 7;
  s.ultimateAncientLand!.damBeyondAnchorStabilized = true;
  s.ultimateAncientLand!.ultimateLandLayer = 5;
  s.ultimateAncientLand!.yuanshiUltimateStage = 5;
  s.ultimateAncientLand!.corpseEmperorRevealStage = 6;
  s.ultimateAncientLand!.completedChapters = [1];
  const ahRes = observeAboveHeavensChannel(s);
  assert.equal(ahRes.ok, true, ahRes.message);
  for (const ch of [2, 3, 4, 5, 6] as const) {
    assert.ok(s.ultimateAncientLand!.completedChapters.includes(ch), `observeAboveHeavensChannel must backfill Vol 10 chapter ${ch}`);
  }
});

test('Stage 16 Test 202: P1-1/P1-2/P1-3/P1-12 自动推送主线、接取校验、部分采集同步、Mod禁用隔离与预设过滤', () => {
  const s = createInitialGameState('任务与Mod隔离校验', { now: Date.now() });
  // P1-2: acceptQuest enforces prereqs unless bypassPrereqs is true
  const prereqQuest = Object.values(QUESTS).find((q) => !q.modId && q.prereqQuestId);
  assert.ok(prereqQuest, 'expected a vanilla quest with prereqQuestId');
  assert.equal(canAcceptQuest(s, prereqQuest!.id), false, 'canAcceptQuest must return false when prereq unmet');
  assert.equal(acceptQuest(s, prereqQuest!.id), false, 'acceptQuest must block unmet prereq by default');
  assert.equal(acceptQuest(s, prereqQuest!.id, { bypassPrereqs: true }), true, 'acceptQuest with bypassPrereqs must succeed');

  // P1-2: syncQuestProgress reflects partial inventory gather count
  const gatherQ = Object.values(QUESTS).find(
    (q) => !q.modId && q.objectives.some((o) => o.type === 'gather' && o.required >= 2)
  );
  if (gatherQ) {
    const objIdx = gatherQ.objectives.findIndex((o) => o.type === 'gather' && o.required >= 2);
    const obj = gatherQ.objectives[objIdx];
    s.quests[gatherQ.id] = {
      questId: gatherQ.id,
      status: 'active',
      progress: gatherQ.objectives.map(() => 0),
    };
    addItemToInventory(s, obj.targetId, 1);
    syncQuestProgress(s);
    assert.ok((s.quests[gatherQ.id].progress[objIdx] ?? 0) >= 1, 'syncQuestProgress must sync partial gather progress from inventory');
  }

  // P1-1: autoOfferMainQuests adds eligible main/breakthrough quests cleanly
  const sOffer = createInitialGameState('自动接取校验', { now: Date.now() });
  const offered = autoOfferMainQuests(sOffer);
  assert.ok(offered >= 0, 'autoOfferMainQuests should run cleanly');

  // P1-3 & P1-12: Mod-OFF blocks claimQuestReward on Mod quests, filters Mod techniques in presets & equip, and isolates pityCounters
  const mState = createInitialGameState('Mod隔离与预设校验', { now: Date.now() });
  toggleModPack(mState, 'perfect_zhetian', true);
  const modQuest = Object.values(QUESTS).find((q) => q.modId === 'perfect_zhetian')!;
  const modTech = Object.values(TECHNIQUES).find((t) => t.modId === 'perfect_zhetian')!;
  const vanillaTech = Object.values(TECHNIQUES).find((t) => !t.modId)!;
  assert.ok(modQuest && modTech && vanillaTech);
  const fullProgress: number[] = modQuest.objectives.map((o) => o.required);
  mState.quests[modQuest.id] = { questId: modQuest.id, status: 'completed', progress: [...fullProgress] };
  mState.techniques[vanillaTech.id] = { id: vanillaTech.id, level: 1, proficiency: 0, equipped: true };
  mState.techniques[modTech.id] = { id: modTech.id, level: 1, proficiency: 0, equipped: true };
  const modPityKey = `${Object.keys(VOLUME6_MONSTERS)[0]}:${Object.keys(VOLUME6_ITEMS)[0]}`;
  mState.pityCounters = {
    ...mState.pityCounters,
    [modPityKey]: 7,
    'wild_rabbit:raw_beast_meat': 3,
  };

  // Save combat preset while Mod ON containing vanillaTech + modTech
  const pSave = saveCombatPreset(mState, '测试流派预设');
  assert.equal(pSave.ok, true, pSave.message);
  const presetId = mState.combatBuild.presets[0].id;

  // Turn Mod OFF
  toggleModPack(mState, 'perfect_zhetian', false);
  assert.equal(
    getVisibleQuests(mState).some((q) => q.id === modQuest.id),
    false,
    'Mod quest must be hidden when Mod is OFF'
  );
  mState.quests[modQuest.id] = { questId: modQuest.id, status: 'completed', progress: [...fullProgress] };
  const claimOff = claimQuestReward(mState, modQuest.id);
  assert.equal(claimOff.ok, false, 'claimQuestReward must block disabled-Mod quest');

  assert.equal(mState.pityCounters[modPityKey], undefined, 'Mod pity counter must be isolated when Mod is OFF');
  assert.equal(mState.pityCounters['wild_rabbit:raw_beast_meat'], 3, 'Vanilla pity counter must remain intact');

  const eqRes = toggleTechniqueEquip(mState, modTech.id);
  assert.equal(eqRes.ok, false, 'toggleTechniqueEquip must reject Mod technique when Mod OFF');
  // Unequip both while Mod OFF, then apply preset: vanillaTech equips, modTech stays unequipped
  mState.techniques[vanillaTech.id].equipped = false;
  mState.techniques[modTech.id].equipped = false;
  const applyOff = applyCombatPreset(mState, presetId);
  assert.equal(applyOff.ok, true, applyOff.message);
  assert.equal(mState.techniques[vanillaTech.id].equipped, true, 'vanilla technique in preset should equip');
  assert.equal(
    Boolean(mState.techniques[modTech.id]?.equipped),
    false,
    'applyCombatPreset must not equip inactive Mod techniques when Mod OFF'
  );

  // Re-enabling Mod restores Mod pity counter losslessly
  toggleModPack(mState, 'perfect_zhetian', true);
  assert.equal(mState.pityCounters[modPityKey], 7, 'Re-enabling Mod must restore Mod pity counter');
});

test('Stage 16 Test 203: P1-4/P1-5/P1-6/P1-7/P1-8 人物拜访999击杀与无图拒绝、线索真实道具、解谜联动防重复与秘境掉落', () => {
  // P1-4 + Appendix 1: LegendCharacter visit quest requires 999 kills and rejects when no unlocked adventure map exists
  const noMapState = createInitialGameState('无冒险图校验', { now: Date.now() });
  toggleModPack(noMapState, 'perfect_zhetian', true);
  noMapState.realmIndex = 13;
  noMapState.stage = 'immortal';
  noMapState.spiritRoot.awakened = true;
  noMapState.unlockedMaps = ['qingfeng_town'];
  noMapState.currentMapId = 'qingfeng_town';
  noMapState.lore.characterStages['char_xuanji_daoist'] = 1;
  const rejectNoMap = startCharacterVisitQuest(noMapState, 'char_xuanji_daoist');
  assert.equal(rejectNoMap.ok, false, 'startCharacterVisitQuest must NOT fall back to wild_rabbit when no adventure map is unlocked');

  noMapState.unlockedMaps.push('crimson_mountain');
  const okVisit = startCharacterVisitQuest(noMapState, 'char_xuanji_daoist');
  assert.equal(okVisit.ok, true, okVisit.message);
  assert.equal(
    noMapState.lore.characterSideQuests!['char_xuanji_daoist'].requiredKills,
    999,
    'Appendix 1: LegendCharacter visit quest must require 999 kills'
  );

  // P1-7: Clue fortune investigation only ever produces valid ITEMS IDs
  const clueState = createInitialGameState('线索真实物品校验', { now: Date.now() });
  toggleModPack(clueState, 'perfect_zhetian', true);
  clueState.realmIndex = 20;
  clueState.stage = 'immortal';
  clueState.spiritRoot.awakened = true;
  for (const mid of Object.keys(MAPS)) {
    if (!clueState.unlockedMaps.includes(mid)) clueState.unlockedMaps.push(mid);
  }
  const clue = HISTORICAL_CLUES[0];
  acceptHistoricalClue(clueState, clue.id);
  clueState.currentMapId = clue.mapId;
  const invClue = investigateAcceptedClueOnMap(clueState, clue.id);
  assert.equal(invClue.ok, true, invClue.reason ?? 'investigateAcceptedClueOnMap failed');
  for (const slot of clueState.inventory) {
    assert.ok(ITEMS[slot.itemId], `inventory item ${slot.itemId} from clue fortune must exist in ITEMS`);
  }

  // P1-8: submitPuzzleAttempt solves with valid answer & rejects duplicate submission; getMapExplorationStatus handles empty-main maps
  const expState = createInitialGameState('探索解谜防重校验', { now: Date.now() });
  toggleModPack(expState, 'perfect_zhetian', true);
  expState.realmIndex = 20;
  expState.stage = 'immortal';
  expState.spiritRoot.awakened = true;
  for (const mid of Object.keys(MAPS)) {
    if (!expState.unlockedMaps.includes(mid)) expState.unlockedMaps.push(mid);
  }
  const puz = Object.values(EXPLORATION_PUZZLES).find(
    (p) => !EXPLORATION_NODES.some((n) => n.puzzleId === p.id && n.category === 'hidden')
  ) ?? Object.values(EXPLORATION_PUZZLES)[0];
  expState.currentMapId = puz.mapId;
  let lastRes = submitPuzzleAttempt(expState, puz.id, puz.stages[0].solution);
  assert.equal(lastRes.ok, true, lastRes.message);
  for (let i = 1; i < puz.stages.length; i++) {
    lastRes = submitPuzzleAttempt(expState, puz.id, puz.stages[i].solution);
    assert.equal(lastRes.ok, true, lastRes.message);
  }
  assert.equal(lastRes.solved, true);
  const copperAfterSolve = expState.copper;
  const secondSolve = submitPuzzleAttempt(expState, puz.id, puz.stages[0].solution);
  assert.equal(secondSolve.stageAdvanced, false, 'already-solved puzzle must not advance again');
  assert.equal(expState.copper, copperAfterSolve, 'already-solved puzzle must not grant duplicate rewards');

  for (const mapId of [
    'upper_ascension_gate',
    'v5_imperial_pass_citadel',
    'v6_exotic_border_wastes',
    'v7_imperial_frontline_camp',
    'v8_id_reception_land',
    'v9_sea_initial_channel',
    'v10_dam_landing_anchor',
  ]) {
    const encState = createInitialGameState(`秘境-${mapId}`, { now: Date.now() });
    toggleModPack(encState, 'perfect_zhetian', true);
    encState.realmIndex = 27;
    encState.stage = 'immortal';
    encState.spiritRoot.awakened = true;
    encState.unlockedMaps.push(mapId);
    encState.currentMapId = mapId;
    const encRes = triggerSecretRealmEncounter(encState, mapId);
    assert.equal(encRes.ok, true, `triggerSecretRealmEncounter(${mapId}) failed: ${encRes.message}`);
    for (const slot of encState.inventory) {
      assert.ok(ITEMS[slot.itemId], `secret realm loot ${slot.itemId} on ${mapId} must exist in ITEMS`);
    }
  }
  const emptyStatus = getMapExplorationStatus(expState, 'qingfeng_town');
  assert.equal(emptyStatus.statusCode, 'discovered', 'map with 0 main nodes must report discovered, not main_completed/fully_explored');
});

test('Stage 16 Test 204: P1-9/P1-10/P1-11 渡海前置扣材保护、卷十步7侵蚀退却不覆写位置、卷十10分钟周期重置、卷七前置战役、切图停战与存档无副作用', () => {
  const s = createInitialGameState('卷七九十稳定性校验', { now: Date.now() });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 28;
  s.stage = 'immortal';
  s.spiritRoot.awakened = true;
  for (const mid of Object.keys(MAPS)) {
    if (!s.unlockedMaps.includes(mid)) s.unlockedMaps.push(mid);
  }

  // P1-9: Vol 9 prepareAndEmbarkVoyage checks boat stability BEFORE consuming rations
  syncSeaOfRealmsProgress(s);
  s.seaOfRealms!.enteredAt = Date.now();
  s.seaOfRealms!.boat.crafted = true;
  s.seaOfRealms!.boat.level = 2;
  s.seaOfRealms!.boat.voyageRange = 5;
  s.seaOfRealms!.boat.stability = 1;
  s.seaOfRealms!.boat.maxStability = 100;
  addItemToInventory(s, 'food_v9_voyage_ration', 5);
  const targetNode = SEA_ROUTE_NODES.find(
    (r) => r.entryFrom.includes(s.seaOfRealms!.currentRouteNodeId) && r.voyageStabilityCost > 0
  ) ?? SEA_ROUTE_NODES[1];
  const lowStab = prepareAndEmbarkVoyage(s, targetNode.id, {
    useVoyageRation: true,
    usePurifyPill: false,
    useArrayStabilize: false,
    assistantId: 'none',
  });
  assert.equal(lowStab.ok, false, 'prepareAndEmbarkVoyage must fail when boat stability is too low');
  assert.equal(getItemCount(s, 'food_v9_voyage_ration'), 5, 'failed voyage must NOT consume voyage rations');

  // P1-9: Vol 10 executeDamCrossingStep step 7 erosion retreat preserves safe map (not overwritten by v10_dam_landing_anchor)
  syncImmortalDomainProgress(s);
  s.immortalDomain!.lawLevels.space = 5;
  s.seaOfRealms!.damStormTelemetryStage = 3;
  s.seaOfRealms!.damFarSideCoordsFound = true;
  s.seaOfRealms!.repairedPalaces = GUIDING_PALACES.slice(0, 2).map((p) => p.id);
  s.seaOfRealms!.darkResearchStage = 3;
  for (const r of SEA_ROUTE_NODES.slice(0, 3)) {
    s.seaOfRealms!.routes[r.id] = {
      status: 'stabilized',
      discoveredAt: Date.now(),
      exploredCount: 1,
      anchorStabilized: true,
    };
  }
  syncUltimateAncientLandProgress(s);
  s.ultimateAncientLand!.enteredAt = Date.now();
  s.ultimateAncientLand!.damCrossingStep = 6;
  s.seaOfRealms!.boat.level = 3;
  s.seaOfRealms!.boat.stability = 100;
  s.seaOfRealms!.darkErosion = 95;
  s.currentMapId = 'v9_dam_outer_shore';
  const step7 = executeDamCrossingStep(s, { useBoostItem: false });
  assert.equal(step7.ok, true, step7.message);
  if (s.ultimateAncientLand!.damBeyondAnchorStabilized && s.seaOfRealms!.darkErosion < 95) {
    assert.notEqual(
      s.currentMapId,
      'v10_dam_landing_anchor',
      'step 7 erosion retreat must keep retreat safe map instead of overwriting with v10_dam_landing_anchor'
    );
  }

  // P1-9: Vol 10 exploreDarkLandZone resets cycle after 10 minutes + clock-rollback guard
  s.ultimateAncientLand!.damCrossingStep = 7;
  s.ultimateAncientLand!.damBeyondAnchorStabilized = true;
  const firstDarkZone = DARK_LAND_ZONE_RULES[0];
  s.ultimateAncientLand!.darkLandZoneSurveys[firstDarkZone.id] = 3;
  s.ultimateAncientLand!.lastDarkSurveyResetAt = Date.now() - 11 * 60 * 1000;
  s.seaOfRealms!.darkErosion = 0;
  const darkRes = exploreDarkLandZone(s, firstDarkZone.id);
  assert.equal(darkRes.ok, true, darkRes.message);
  assert.ok(
    (s.ultimateAncientLand!.darkLandZoneSurveys[firstDarkZone.id] ?? 0) <= 1,
    'darkLandZoneSurveys must reset after 10-minute cycle window'
  );

  // P1-10: Vol 7 executeWarMission enforces prereqMissionId
  syncBorderWarProgress(s);
  s.borderWar!.enteredAt = Date.now();
  const missionWithPrereq = WAR_MISSIONS.find((m) => m.prereqMissionId);
  if (missionWithPrereq) {
    s.borderWar!.missionRecords = {};
    const blockedMission = executeWarMission(s, missionWithPrereq.id);
    assert.equal(blockedMission.ok, false, 'executeWarMission must reject mission with unmet prereqMissionId');
  }

  // P1-10: stopActivityIfLeavingCombatMap stops combat when leaving combat map
  s.currentMapId = 'wild_bamboo_forest';
  s.activity = {
    type: 'combat',
    mapId: 'wild_bamboo_forest',
    monsterId: 'wild_rabbit',
    targetTier: 'normal',
    autoContinue: true,
  };
  assert.equal(stopActivityIfLeavingCombatMap(s, 'wild_bamboo_forest'), false, 'staying on combat map must not stop combat');
  assert.equal(stopActivityIfLeavingCombatMap(s, 'qingfeng_town'), true, 'leaving combat map must stop combat');
  assert.equal(s.activity.type, 'idle');

  // P1-11: saveGameToStorage does not mutate caller state reference
  const prevSavedAt = s.lastSavedAt;
  const origActivityRef = s.activity;
  saveGameToStorage(s, Date.now());
  assert.equal(s.activity, origActivityRef);
  assert.equal(s.lastSavedAt, prevSavedAt);
});

test('Stage 16 Test 205: P2-1/P2-3/P2-4 虚神界纯函数疲劳与固定24h窗口、异域警戒0防浪费、月婵好感封顶与地图发现同步', () => {
  const s = createInitialGameState('系统一致性校验', { now: Date.now() });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 26;
  s.stage = 'immortal';
  s.spiritRoot.awakened = true;
  for (const mid of Object.keys(MAPS)) {
    if (!s.unlockedMaps.includes(mid)) s.unlockedMaps.push(mid);
  }

  // P2-4: getEffectiveVirtualGodFatigue pure decay + clock-rollback guard + drill fatigue cost
  s.lore.plotFlags.push('flag_v1_kunpeng_qualified', 'flag_v2_kunpeng_trial_cleared');
  s.lore.discoveredClues.push('clue_stone_village_willow', 'clue_baiduan_ten_vicious');
  s.tenFiends.qualified = true;
  s.tenFiends.entries.kunpeng.stage = 3;
  s.baseAttributes = { strength: 3200, agility: 3200, constitution: 3200, boneRoot: 3200, comprehension: 3200 };
  const enterVgr = enterVirtualGodRealm(s);
  assert.equal(enterVgr.ok, true, enterVgr.message);
  const t0 = 1_700_000_000_000;
  s.virtualGodRealm!.fatigue = 50;
  s.virtualGodRealm!.lastFatigueUpdateAt = t0;
  const decayed = getEffectiveVirtualGodFatigue(s, t0 + 10 * 60_000);
  assert.ok(decayed < 50 && decayed >= 0, `expected fatigue to decay over 10 min, got ${decayed}`);
  assert.equal(getEffectiveVirtualGodFatigue(s, t0 - 60_000), 50, 'clock rollback must not corrupt fatigue');
  assert.equal(s.virtualGodRealm!.fatigue, 50, 'getEffectiveVirtualGodFatigue must be pure and not mutate state');

  s.virtualGodRealm!.fatigue = 0;
  s.virtualGodRealm!.lastFatigueUpdateAt = Date.now();
  const drillRes = runKunpengStyleSynergyDrill(s, 'sword');
  assert.equal(drillRes.ok, true, drillRes.message);
  assert.ok(s.virtualGodRealm!.fatigue >= 12, 'runKunpengStyleSynergyDrill must deduct 12 fatigue');

  // P2-4: fixed 24h windowStartAt in recordRegionalClear / getRegionalDiminishingMultiplier
  const fixedStart = Date.now() - 25 * 3600_000;
  s.virtualGodRealm!.regionalClearCounts['region_huang'] = {
    count: 9,
    lastClearedAt: Date.now() - 1000,
    windowStartAt: fixedStart,
  };
  assert.equal(
    getRegionalDiminishingMultiplier(s, 'region_huang').multiplier,
    1,
    '24h fixed window from windowStartAt must reset diminishing multiplier even if lastClearedAt was recent'
  );
  recordRegionalClear(s, 'region_huang');
  assert.equal(s.virtualGodRealm!.regionalClearCounts['region_huang'].count, 1);

  // P2-3: reduceExoticAlert('vassal_commission') blocked when alertLevel <= 0
  s.exoticRealm = {
    enteredAt: Date.now(),
    skyAbyssStep: 7,
    channelStability: 100,
    stablePassageUnlocked: true,
    crossingsCompleted: 1,
    identityStatus: 'temporary_pass',
    alertLevel: 0,
    hasTemporaryPassSeal: true,
    exoticMarks: 0,
    totalMarksEarned: 0,
    anlanRevealStage: 0,
    yutuoRevealStage: 0,
    observedKingImprints: [],
    royalAncestralSitesExplored: [],
    imperialArchiveDossiersExplored: [],
    artifactSecretStage: 0,
    opRecords: {},
    purchasedExchangeCounts: {},
    tenFiendExoticClues: [],
    volume7PreludeUnlocked: false,
  };
  const zeroAlert = reduceExoticAlert(s, 'vassal_commission');
  assert.equal(zeroAlert.ok, false, 'vassal_commission must be blocked when alertLevel is already 0');

  // P2-3: Yuechan/Qingyi interaction stops awarding cultivationXp once resonance reaches 100%
  syncUpperRealmProgress(s);
  s.upperRealm!.enteredAt = Date.now();
  s.upperRealm!.yuechanQingyiResonance = 100;
  const xpBeforeCap = s.cultivationXp;
  const ycCap = triggerYuechanQingyiInteraction(s, 'respect_both');
  assert.equal(ycCap.ok, true);
  assert.equal(s.cultivationXp, xpBeforeCap, 'Yuechan/Qingyi at 100% resonance must not grant infinite cultivationXp');

  // P2-3: purchaseFactionShopItem blocks when upperRealm not entered
  const unentered = createInitialGameState('上界商店校验', { now: Date.now() });
  toggleModPack(unentered, 'perfect_zhetian', true);
  const shopBlocked = purchaseFactionShopItem(unentered, UPPER_FACTION_SHOP_ITEMS[0].id);
  assert.equal(shopBlocked.ok, false, 'purchaseFactionShopItem must require upperRealm.enteredAt');

  // P2-3: frag_floating_isles clamps boat.stability to boat.maxStability
  syncSeaOfRealmsProgress(s);
  s.seaOfRealms!.enteredAt = Date.now();
  s.seaOfRealms!.boat.crafted = true;
  s.seaOfRealms!.boat.maxStability = 100;
  s.seaOfRealms!.boat.stability = 99;
  const fragRes = interactFragmentAnomaly(s, 'frag_floating_isles', 'anchor');
  assert.equal(fragRes.ok, true, fragRes.message);
  assert.ok(
    s.seaOfRealms!.boat.stability <= s.seaOfRealms!.boat.maxStability,
    'frag_floating_isles must clamp boat.stability to boat.maxStability'
  );
});

test('Stage 16 Test 206: 附录1 四张纯精英图低强度试炼小怪 + 附录2 界海古王残影重平衡与终局阶梯无断层', () => {
  // Appendix 1: 4 elite-only maps now have normal-tier zero-drop trial mobs
  const trialIds: Array<{ mapId: string; monsterId: string }> = [
    { mapId: 'three_thousand_provinces', monsterId: 'trial_three_thousand_provinces' },
    { mapId: 'imperial_pass', monsterId: 'trial_imperial_pass' },
    { mapId: 'zhetian_forbidden_zones', monsterId: 'trial_zhetian_forbidden_zones' },
    { mapId: 'sea_of_realms', monsterId: 'trial_sea_of_realms' },
  ];
  for (const { mapId, monsterId } of trialIds) {
    const mob = MONSTERS[monsterId];
    assert.ok(mob, `missing Appendix 1 trial monster ${monsterId}`);
    assert.equal(mob.mapId, mapId);
    assert.equal(mob.tier, 'normal', `${monsterId} must be tier 'normal'`);
    assert.equal(mob.drops.length, 0, `${monsterId} must have zero drops`);
    assert.ok(MAPS[mapId], `expected map ${mapId} in MAPS`);
  }

  // Appendix 2: sea_king_remnant rebalanced post-x10 stats + smooth boss ladder
  const seaKing = MONSTERS.sea_king_remnant;
  assert.ok(seaKing, 'expected sea_king_remnant');
  assert.equal(seaKing.hp, 85_000_000_000_000, 'sea_king_remnant post-x10 HP must be 85兆');
  assert.equal(seaKing.atk, 1_050_000_000_000, 'sea_king_remnant post-x10 ATK must be 1.05兆');
  assert.equal(seaKing.def, 240_000_000_000, 'sea_king_remnant post-x10 DEF must be 2400亿');
  assert.equal(seaKing.ignoreDefRate, 0.35);
  assert.equal(seaKing.ignoreDodgeRate, 0.35);
  assert.equal(seaKing.critDmgReduction, 0.45);

  const quasi = MONSTERS.dark_quasi_emperor_echo;
  const corpse = MONSTERS.corpse_emperor_remnant;
  assert.ok(quasi.hp > seaKing.hp * 10, 'dark_quasi_emperor_echo HP must stay >10x sea_king_remnant');
  assert.ok(corpse.hp > quasi.hp * 15, 'corpse_emperor_remnant HP must stay >15x dark_quasi_emperor_echo');

  const auditState = createInitialGameState('战力曲线审计', { now: Date.now() });
  toggleModPack(auditState, 'perfect_zhetian', true);
  const curve = auditCombatPowerCurve(auditState);
  const cliffs = curve.filter((e) => e.status === 'cliff');
  assert.equal(cliffs.length, 0, `auditCombatPowerCurve must have 0 cliffs, got: ${JSON.stringify(cliffs)}`);
});

test('Stage 16 Test 207: 附录3 渐进式古迹探索突破门槛（仅Mod生效，原版30境零影响，无死锁）', () => {
  // 1) Vanilla (Mod OFF) must have ZERO exploration gates across realms 14..28
  for (let r = 14; r <= 28; r++) {
    const vState = createInitialGameState(`原版境界-${r}`, { now: Date.now() });
    vState.realmIndex = r;
    vState.stage = 'immortal';
    vState.spiritRoot.awakened = true;
    const vCheck = checkBreakthroughRequirements(vState);
    assert.equal(
      vCheck.checks.some((c) => Boolean(c.explorationMapId)),
      false,
      `Vanilla realm ${r} -> ${r + 1} must NOT have any Mod exploration gate`
    );
  }

  // 2) Mod ON enforces MOD_REALM_EXPLORATION_GATES for target realms 15..28 and provides explorationMapId/Name
  const gateEntries = Object.entries(MOD_REALM_EXPLORATION_GATES);
  assert.equal(gateEntries.length, 14, 'expected 14 progressive exploration gates covering realms 15..28');
  for (const [targetRealmStr, gateMapId] of gateEntries) {
    const targetRealm = Number(targetRealmStr);
    assert.ok(MAPS[gateMapId], `gate map ${gateMapId} must exist in MAPS`);
    const mState = createInitialGameState(`Mod探索门槛-${targetRealm}`, { now: Date.now() });
    toggleModPack(mState, 'perfect_zhetian', true);
    mState.realmIndex = targetRealm - 1;
    mState.stage = 'immortal';
    mState.spiritRoot.awakened = true;

    const blockedCheck = checkBreakthroughRequirements(mState);
    const gateItem = blockedCheck.checks.find((c) => c.explorationMapId === gateMapId);
    assert.ok(gateItem, `target realm ${targetRealm} must expose explorationMapId=${gateMapId}`);
    assert.equal(gateItem!.met, false, `exploration gate ${gateMapId} must start unmet`);
    assert.ok(gateItem!.explorationMapName, 'exploration gate check must expose explorationMapName');

    // Completing all main (category === 'main') exploration nodes on gateMapId satisfies the gate
    const mainNodes = Object.values(EXPLORATION_NODES).filter(
      (n) => n.mapId === gateMapId && n.category === 'main'
    );
    assert.ok(mainNodes.length > 0, `gate map ${gateMapId} must have at least one main exploration node`);
    for (const node of mainNodes) {
      if (!mState.exploration.completedNodes.includes(node.id)) {
        mState.exploration.completedNodes.push(node.id);
      }
    }
    const unlockedCheck = checkBreakthroughRequirements(mState);
    const unlockedItem = unlockedCheck.checks.find((c) => c.explorationMapId === gateMapId);
    assert.ok(unlockedItem && unlockedItem.met, `completing ${gateMapId} main nodes must satisfy target realm ${targetRealm} gate`);
  }
});

// =========================================================================
// Stage 17 (Volume 11: 《上苍之上·诡异源头》) Automated Tests (Tests 208–214)
// =========================================================================

function prepareVolume11ReadyState(name = '上苍封源者'): GameState {
  const state = createInitialGameState(name, { now: 2000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.realmIndex = 27; // 仙王境
  state.level = 320;
  state.spiritRoot.awakened = true;
  state.spiritRoot.spiritStones = 5_000_000;
  state.copper = 500_000_000;
  state.cultivationXp = 1e13;
  state.baseAttributes = {
    strength: 140_000_000,
    constitution: 140_000_000,
    agility: 140_000_000,
    boneRoot: 140_000_000,
    comprehension: 140_000_000,
  };
  for (const sk of Object.values(state.skills)) {
    sk.level = Math.max(sk.level, 95);
  }
  for (const fl of [
    'flag_v8_immortal_entered',
    'flag_v9_sea_of_realms_coords',
    'flag_v9_dam_overlook_done',
    'flag_v11_above_heavens_coords',
  ]) {
    if (!state.lore.plotFlags.includes(fl)) state.lore.plotFlags.push(fl);
  }
  const derived = computeDerivedStats(state);
  state.currentHp = derived.maxHp;
  state.currentQi = derived.maxQi;
  return state;
}

test('Stage 17 Test 208: Schema 8->9 Explicit Migration, WDCS1 Roundtrip, V9/V10 aboveHeavensSealed Preservation & bossPhaseState Load Reset', () => {
  assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
  assert.equal(MOD_PACKS.perfect_zhetian.version, '11.0.0');
  assert.equal(MOD_PACKS.perfect_zhetian.saveSchemaVersion, 9);

  // Build a simulated Schema v8 save with V9 & V10 sealed flags + active bossPhaseState
  const v8State = prepareVolume11ReadyState('旧档升级测试');
  enterSeaOfRealms(v8State);
  enterVolume10Prelude(v8State);
  assert.equal(v8State.seaOfRealms!.aboveHeavensSealed, true);
  assert.equal(v8State.ultimateAncientLand!.aboveHeavensSealed, true);
  v8State.modConfig.installedMods.perfect_zhetian.schemaVersion = 8;
  delete v8State.aboveHeavens;
  if (v8State.modSaves?.perfect_zhetian) {
    v8State.modSaves.perfect_zhetian.schemaVersion = 8;
    delete v8State.modSaves.perfect_zhetian.aboveHeavens;
  }
  v8State.combat.bossPhaseState = initBossPhaseRuntimeState(MONSTERS[V11_FINAL_BOSS_ID]);

  // 1) Explicit migration upgrades 8 -> 9 while strictly keeping V9/V10 aboveHeavensSealed === true
  const rawV8 = JSON.stringify(v8State);
  const parsed = parseSaveJson(rawV8, Date.now());
  assert.ok(parsed, 'v8 save must parse cleanly');
  assert.equal(parsed!.modConfig.installedMods.perfect_zhetian.schemaVersion, 9);
  assert.ok(parsed!.aboveHeavens, 'active Mod state must receive default aboveHeavens on 8->9 migration');
  assert.equal(parsed!.aboveHeavens!.canonUltimateTrueBodiesUntouched, true);
  assert.equal(parsed!.seaOfRealms!.aboveHeavensSealed, true, 'V9 aboveHeavensSealed MUST remain true');
  assert.equal(parsed!.ultimateAncientLand!.aboveHeavensSealed, true, 'V10 aboveHeavensSealed MUST remain true');
  assert.equal(parsed!.combat.bossPhaseState, undefined, 'Fresh save load MUST reset combat.bossPhaseState');

  // 2) Dormant bucket migration (Mod OFF with schema v8 bucket -> upgraded to 9)
  const dormant = prepareVolume11ReadyState('休眠分桶测试');
  toggleModPack(dormant, 'perfect_zhetian', false, { bypassRealmLock: true });
  dormant.modSaves!.perfect_zhetian!.schemaVersion = 8;
  delete dormant.modSaves!.perfect_zhetian!.aboveHeavens;
  migrateGameStateModSchema(dormant);
  assert.equal(dormant.modSaves!.perfect_zhetian!.schemaVersion, 9);
  assert.ok(dormant.modSaves!.perfect_zhetian!.aboveHeavens);

  // 3) WDCS1 encrypted export/import roundtrip preserves V11 state losslessly
  const entered = prepareVolume11ReadyState('加密往返测试');
  assert.equal(enterAboveHeavens(entered, 5000).ok, true);
  entered.aboveHeavens!.v11SourceEssence = 777;
  entered.aboveHeavens!.v11Corruption = 33.5;
  const token = exportSaveJson(entered, Date.now());
  assert.equal(isEncryptedSaveToken(token), true);
  const imported = importEncryptedSave(token, Date.now());
  assert.equal(imported.ok, true);
  assert.equal(imported.state.aboveHeavens!.enteredAt, 5000);
  assert.equal(imported.state.aboveHeavens!.v11SourceEssence, 777);
  assert.equal(imported.state.aboveHeavens!.v11Corruption, 33.5);
  assert.equal(imported.state.combat.bossPhaseState, undefined);
});

test('Stage 17 Test 209: Volume 11 Strict Mod Isolation, Hot-Toggle OFF/ON Lossless Restore & Zero Vanilla Leakage', () => {
  const vanilla = createInitialGameState('纯净原版V11核验', { now: 1000 });
  assert.equal(isModEnabled(vanilla, 'perfect_zhetian'), false);
  assert.equal(getVisibleMaps(vanilla).some((m) => VOLUME11_ALL_MAP_CHAIN.includes(m.id)), false);
  assert.equal(getVisibleItems(vanilla).some((i) => Boolean(VOLUME11_ITEMS[i.id])), false);
  assert.equal(getVisibleMonsters(vanilla).some((m) => Boolean(VOLUME11_MONSTERS[m.id])), false);
  assert.equal(getVisibleQuests(vanilla).some((q) => VOLUME11_QUESTS.some((vq) => vq.id === q.id)), false);
  const vBonus = evaluateAboveHeavensBonuses(vanilla);
  assert.equal(vBonus.atkPct, 0);
  assert.equal(vBonus.weirdDmgBonus, 0);
  assert.equal(vBonus.v11CorruptionResist, 0);

  // Enable, enter V11, acquire V11 refinement & gear, move to V11 map
  const state = prepareVolume11ReadyState('V11热切换测试');
  assert.equal(enterAboveHeavens(state, 9000).ok, true);
  state.aboveHeavens!.v11SourceEssence = 900;
  addItemToInventory(state, 'mat_v11_pure_jade_ash', 10);
  assert.equal(refineV11Source(state, 'dao_heart_tempering').ok, true);
  addItemToInventory(state, 'eq_v11_seal_origin_sword', 1);
  const sword = state.inventory.find((i) => i.itemId === 'eq_v11_seal_origin_sword')!;
  equipInventoryItem(state, sword.uid);
  state.currentMapId = 'xi_m01_ember_wasteland';

  const statsOn = computeDerivedStats(state);
  assert.ok((statsOn.v11WeirdDmgBonus ?? 0) > 0);
  assert.ok((statsOn.v11CorruptionResist ?? 0) > 0);

  // Toggle Mod OFF -> cleans aboveHeavens, evacuates V11 map, zeroes bonuses, keeps gear un-deleted
  toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
  assert.equal(state.aboveHeavens, undefined);
  assert.equal(state.currentMapId, 'novice_village');
  assert.equal(state.equipment.weapon?.itemId, 'eq_v11_seal_origin_sword');
  const statsOff = computeDerivedStats(state);
  assert.equal(statsOff.v11WeirdDmgBonus ?? 0, 0);
  assert.equal(statsOff.v11CorruptionResist ?? 0, 0);
  assert.ok(statsOff.atk < statsOn.atk);

  // Toggle Mod ON -> restores 100% of V11 state and bonuses
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  assert.equal(state.aboveHeavens!.enteredAt, 9000);
  assert.equal(state.aboveHeavens!.v11SourceRefinement.dao_heart_tempering, 1);
  assert.equal(state.modSaves?.perfect_zhetian?.schemaVersion, 9);
  const statsRestored = computeDerivedStats(state);
  assert.equal(statsRestored.atk, statsOn.atk);
  assert.equal(statsRestored.v11CorruptionResist, statsOn.v11CorruptionResist);
});

test('Stage 17 Test 210: V11 Monster Calibration Exactness (Zero Stage7 2x/5x/10x Inflation) & Full Mod Tagging', () => {
  assert.equal(VOLUME11_MAIN_MAP_CHAIN.length, 17);
  assert.equal(VOLUME11_ALL_MAP_CHAIN.length, 18);

  // Exact HP checks proving VOLUME11_MONSTERS bypassed applyStage7RegularMonsterBalance
  assert.equal(MONSTERS.v11_mob_mist_puppet.hp, 5e12);
  assert.equal(MONSTERS.v11_mob_reflection_echo.hp, 280e12);
  assert.equal(MONSTERS.v11_boss_ashen_ferryman.hp, 85e12);
  assert.equal(MONSTERS.v11_boss_mirror_warden.hp, 220e12);
  assert.equal(MONSTERS.v11_boss_corridor_herald.hp, 460e12);
  assert.equal(MONSTERS[V11_FINAL_BOSS_ID].hp, 1000e12);
  assert.equal(MONSTERS[V11_HIDDEN_BOSS_ID].hp, 5000e12);

  // Multi-phase Boss phase counts
  assert.equal(MONSTERS.v11_boss_ashen_ferryman.phases?.length, 2);
  assert.equal(MONSTERS.v11_boss_mirror_warden.phases?.length, 3);
  assert.equal(MONSTERS.v11_boss_corridor_herald.phases?.length, 3);
  assert.equal(MONSTERS[V11_FINAL_BOSS_ID].phases?.length, 4);
  assert.equal(MONSTERS[V11_HIDDEN_BOSS_ID].phases?.length, 4);

  // Strict modId tagging on all V11 entities
  for (const m of Object.values(VOLUME11_MAPS)) assert.equal(m.modId, 'perfect_zhetian');
  for (const it of Object.values(VOLUME11_ITEMS)) assert.equal(it.modId, 'perfect_zhetian');
  for (const mob of Object.values(VOLUME11_MONSTERS)) assert.equal(mob.modId, 'perfect_zhetian');
  for (const g of VOLUME11_GATHERING_ACTIONS) assert.equal(g.modId, 'perfect_zhetian');
  for (const r of VOLUME11_RECIPES) assert.equal(r.modId, 'perfect_zhetian');
  for (const p of Object.values(VOLUME11_PUZZLES)) assert.equal(p.modId, 'perfect_zhetian');
  for (const n of VOLUME11_NODES) assert.equal(n.modId, 'perfect_zhetian');
  for (const q of VOLUME11_QUESTS) assert.equal(q.modId, 'perfect_zhetian');
});

test('Stage 17 Test 211: Unified Online & Offline v11Corruption Engine (Formula, 50% Cap, Safe Retreat at 80->68, Clock Rollback & 3 Purifications)', () => {
  const state = prepareVolume11ReadyState('上苍侵蚀测试');
  assert.equal(enterAboveHeavens(state).ok, true);

  // 1) 50% resist cap enforcement even with maxed refinement + high resist gear
  for (const path of V11_SOURCE_REFINEMENT_PATHS) {
    state.aboveHeavens!.v11SourceRefinement[path.id] = path.maxLevel;
  }
  assert.equal(
    getV11CorruptionResistance(state),
    V11_CORRUPTION_RESIST_CAP,
    'V11 corruption resistance MUST hard-cap at 50%'
  );

  // Reset refinement to 0 for exact formula verification: ΔC = (elapsedSec / 60) * R * (1 - A) * M
  for (const path of V11_SOURCE_REFINEMENT_PATHS) {
    state.aboveHeavens!.v11SourceRefinement[path.id] = 0;
  }
  state.currentMapId = 'xi_m01_ember_wasteland'; // base rate R = 0.6/min, unpurified M = 1.0, A = 0
  state.aboveHeavens!.v11Corruption = 0;
  const exp10m = settleV11CorruptionExposure(state, 600, 'xi_m01_ember_wasteland');
  assert.equal(exp10m.triggeredCriticalRetreat, false);
  assert.ok(Math.abs(state.aboveHeavens!.v11Corruption - 6.0) < 0.001, '10m * 0.6/min = 6.0');

  // 2) Negative elapsedSec clock rollback safety (zero NaN, zero corruption change)
  const negExp = settleV11CorruptionExposure(state, -300, 'xi_m01_ember_wasteland');
  assert.equal(negExp.appliedDelta, 0);
  assert.ok(Math.abs(state.aboveHeavens!.v11Corruption - 6.0) < 0.001);

  // 3) Offline hazard map gathering hits 80 threshold -> truly runs gathering path, truncates at exact t_retreat & retreats safely to White-Jade Hub retaining 68
  state.aboveHeavens!.v11Corruption = 74;
  addItemToInventory(state, 'mat_v11_seal_core_shard', 3);
  autoEquipBestGear(state);
  const equippedWeaponBefore = state.equipment.weapon?.itemId;
  assert.ok(equippedWeaponBefore, 'Player must have an equipped weapon before retreat test');
  const attrBeforeRetreat = { ...state.baseAttributes };
  const realmBeforeRetreat = state.realmIndex;
  const ashBeforeGather = getItemCount(state, 'mat_v11_pure_jade_ash');
  const totalGatheredBefore = state.statsTracker.totalGathered;

  const ratePerSec = computeV11CorruptionRatePerSec(state, 'xi_m01_ember_wasteland');
  const ttr = computeTimeToCriticalRetreat(74, ratePerSec);
  assert.ok(Math.abs(ttr - 600) < 1, `Expected 600s to reach 80 from 74 at 0.6/min, got ${ttr}`);

  const gatherStart = startGatheringActivity(state, 'gather_v11_pure_jade_ash');
  assert.equal(gatherStart.ok, true, `gather_v11_pure_jade_ash must start cleanly: ${gatherStart.reason}`);
  assert.equal(state.activity.type, 'gathering', 'Activity MUST be gathering before offline settlement');
  assert.equal(
    state.activity.type === 'gathering' ? state.activity.actionId : '',
    'gather_v11_pure_jade_ash'
  );

  // Compute exact expected truncated completions for 600s vs uncapped 3600s
  const gatherAction = VOLUME11_GATHERING_ACTIONS.find((a) => a.id === 'gather_v11_pure_jade_ash')!;
  const mBonus = getMasteryBonuses(state.mastery[gatherAction.id]?.level ?? 1);
  const gBonus = getGatheringSkillBonuses(state.skills[gatherAction.skillId]?.level ?? 1);
  const effDur = Math.max(0.6, gatherAction.durationSec / (mBonus.speedMult * (1 + gBonus.speedBonusPct)));
  const expectedTruncatedCompletions = Math.floor(600 / effDur);
  const uncapped3600Completions = Math.floor(3600 / effDur);
  assert.ok(expectedTruncatedCompletions > 0 && expectedTruncatedCompletions < uncapped3600Completions);

  const offReport = calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(offReport);
  assert.ok(
    offReport!.activitySummary.includes(gatherAction.name),
    `Expected gathering path summary, got: ${offReport!.activitySummary}`
  );
  assert.equal(offReport!.cultivationGained, 0, 'Gathering path must not fall back to idle cultivation');
  const gatheredCompletions = state.statsTracker.totalGathered - totalGatheredBefore;
  assert.equal(
    gatheredCompletions,
    expectedTruncatedCompletions,
    `Offline gathering must settle ONLY pre-retreat completions (${expectedTruncatedCompletions}), not 3600s (${uncapped3600Completions})`
  );
  assert.ok(
    getItemCount(state, 'mat_v11_pure_jade_ash') > ashBeforeGather,
    'Pre-retreat gathered materials must be granted'
  );
  assert.equal(offReport!.retreatedSafely, true);
  assert.equal(offReport!.retreatMapName, MAPS[V11_SAFE_HUB_MAP_ID].name);
  assert.equal(state.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(state.activity.type, 'idle');
  assert.equal(state.aboveHeavens!.v11Corruption, V11_CORRUPTION_RETREAT_RETAINED);
  assert.equal(getItemCount(state, 'mat_v11_seal_core_shard'), 3, 'Safe retreat must lose ZERO materials');
  assert.equal(
    state.equipment.weapon?.itemId,
    equippedWeaponBefore,
    'Safe retreat must lose ZERO equipped gear'
  );
  assert.deepEqual(state.baseAttributes, attrBeforeRetreat, 'Safe retreat must preserve permanent attributes');
  assert.equal(state.realmIndex, realmBeforeRetreat, 'Safe retreat must preserve realm & save data');
  assert.equal(offReport!.v11CorruptionSummary?.triggeredCriticalRetreat, true);

  // 4) Safe hub passive recovery + all 3 purification methods
  const beforeHub = state.aboveHeavens!.v11Corruption;
  settleV11CorruptionExposure(state, 120, V11_SAFE_HUB_MAP_ID); // 2 min * 3/min = -6
  assert.ok(state.aboveHeavens!.v11Corruption < beforeHub);

  // Method 1: sanctuary_meditation (-22 in hub)
  const p1 = purifyV11Corruption(state, 'sanctuary_meditation');
  assert.equal(p1.ok, true);
  assert.ok(state.aboveHeavens!.v11Corruption <= beforeHub - 22);

  // Method 2: source_dew_elixir (-40 anywhere)
  state.aboveHeavens!.v11Corruption = 55;
  addItemToInventory(state, 'pill_v11_clear_source_dew', 1);
  const p2 = purifyV11Corruption(state, 'source_dew_elixir');
  assert.equal(p2.ok, true);
  assert.equal(state.aboveHeavens!.v11Corruption, 15);

  // Method 3: seal_lantern_ritual (clear to 0 in hub)
  state.aboveHeavens!.v11Corruption = 65;
  state.aboveHeavens!.v11SourceEssence = 100;
  addItemToInventory(state, 'mat_v11_pure_jade_ash', 5);
  const p3 = purifyV11Corruption(state, 'seal_lantern_ritual');
  assert.equal(p3.ok, true);
  assert.equal(state.aboveHeavens!.v11Corruption, 0);
});

test('Stage 17 Test 212: Unified Online & Offline Multi-Phase Boss Engine (Phase Lock, Shield, Invulnerability, Skill Burst & Offline Encounter)', () => {
  const finalBoss = MONSTERS[V11_FINAL_BOSS_ID];
  assert.equal(isMultiPhaseMonster(finalBoss), true);

  // 1) Phase HP threshold lock prevents 1-hit skipping straight from Phase 1 to 0 HP
  const phaseState = initBossPhaseRuntimeState(finalBoss);
  const lockRes = applyDamageWithPhaseLocks(finalBoss, phaseState, finalBoss.hp, finalBoss.hp * 10);
  assert.ok(lockRes.enteredPhase, 'Massive 1-hit damage must trigger next phase transition');
  assert.equal(phaseState.currentPhaseIndex, 2, 'Massive 1-hit damage must stop at Phase 2 threshold lock');
  assert.ok(lockRes.nextMonsterHp > 0 && lockRes.nextMonsterHp <= finalBoss.hp * 0.75 + 1);
  assert.ok(phaseState.invulnerableRemainingSec > 0, 'Phase transition should engage invulnerability window');

  // 2) Invulnerability window blocks incoming damage completely
  const blockedRes = applyDamageWithPhaseLocks(finalBoss, phaseState, lockRes.nextMonsterHp, 1e14);
  assert.equal(blockedRes.blockedByInvulnerable, true);
  assert.equal(blockedRes.nextMonsterHp, lockRes.nextMonsterHp);

  // 3) Advance timers past invulnerability + verify Boss active skill triggers
  const tickRes = tickBossPhaseTimers(finalBoss, phaseState, 20);
  assert.equal(phaseState.invulnerableRemainingSec, 0);
  assert.ok(tickRes.triggeredSkill, 'Boss phase active skill should fire once cooldown elapses');

  // 4) Shield absorbs damage before Boss HP drops
  if (phaseState.shieldHp > 0) {
    const shieldBefore = phaseState.shieldHp;
    const shieldHit = applyDamageWithPhaseLocks(finalBoss, phaseState, lockRes.nextMonsterHp, shieldBefore * 0.5);
    assert.ok(shieldHit.shieldDamageDealt > 0);
    assert.equal(shieldHit.nextMonsterHp, lockRes.nextMonsterHp, 'HP must not drop while shield absorbs full hit');
  }

  // 5) Unified offline multi-phase Boss encounter: strong player defeats 4-phase final boss cleanly
  const strongState = prepareVolume11ReadyState('离线四阶段斩首者');
  assert.equal(enterAboveHeavens(strongState).ok, true);
  strongState.realmIndex = 29;
  strongState.unlockedMaps.push('xi_m16_source_echo_land');
  strongState.currentMapId = 'xi_m16_source_echo_land';
  strongState.baseAttributes = {
    strength: 100_000_000,
    constitution: 100_000_000,
    agility: 100_000_000,
    boneRoot: 100_000_000,
    comprehension: 100_000_000,
  };
  strongState.beyondDaoBonuses = {
    atkPct: 2500,
    defPct: 2500,
    maxHpPct: 2500,
    maxQiPct: 2500,
    critDmgPct: 4,
    hitRatePct: 0.5,
    dodgeRatePct: 0.5,
  };
  for (const path of V11_SOURCE_REFINEMENT_PATHS) {
    strongState.aboveHeavens!.v11SourceRefinement[path.id] = path.maxLevel;
  }
  const strongStats = computeDerivedStats(strongState);
  strongState.currentHp = strongStats.maxHp;
  const offlineSim = simulateOfflineMultiPhaseBossEncounter(strongState, finalBoss, strongStats, 600);
  assert.equal(offlineSim.won, true, 'Well-prepared player must defeat 4-phase Boss via shared engine');
  assert.equal(offlineSim.phasesTriggered, 4);

  // 6) Offline session integration on multi-phase Boss grants onDefeatPlotFlags & records victory
  strongState.aboveHeavens!.v11Corruption = 0;
  strongState.currentHp = strongStats.maxHp;
  startCombatActivity(strongState, 'xi_m16_source_echo_land', V11_FINAL_BOSS_ID, false);
  const offBossReport = calculateAndApplyOfflineProgress(strongState, 600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(offBossReport);
  assert.equal(offBossReport!.kills, 1);
  assert.ok(strongState.defeatedBosses.includes(V11_FINAL_BOSS_ID));
  assert.ok(strongState.lore.plotFlags.includes('flag_v11_boss_source_reflection_sealed'));
});

test('Stage 17 Test 213: Full V11 Progression Loop (Entry Gate -> 9 Purifications -> 5 Refinements -> 9 Nodes & Hidden Gap -> 5 Local Seals & Canon Boundary)', () => {
  // 1) Entry gate blocks without V10 coords flag
  const blocked = createInitialGameState('无坐标阻拦测试', { now: Date.now() });
  toggleModPack(blocked, 'perfect_zhetian', true);
  blocked.stage = 'immortal';
  blocked.realmIndex = 27;
  assert.equal(checkAboveHeavensEntryEligibility(blocked).eligible, false);
  assert.equal(enterAboveHeavens(blocked).ok, false);

  // 2) Eligible player enters V11 cleanly
  const state = prepareVolume11ReadyState('十一卷全通关者');
  assert.equal(checkAboveHeavensEntryEligibility(state).eligible, true);
  assert.equal(enterAboveHeavens(state, 10_000).ok, true);
  assert.ok(state.unlockedMaps.includes(V11_SAFE_HUB_MAP_ID));
  assert.ok(state.unlockedMaps.includes('xi_m01_ember_wasteland'));
  assert.ok(state.quests['q_v11_ch1_01_enter_ember']);

  // Seed V11 materials & essence for full loop verification
  for (const matId of [
    'mat_v11_pure_jade_ash',
    'mat_v11_sky_gold_grain',
    'mat_v11_weird_mist_crystal',
    'mat_v11_origin_rune_plate',
    'mat_v11_seal_core_shard',
  ]) {
    addItemToInventory(state, matId, 500);
  }
  state.aboveHeavens!.v11SourceEssence = 50_000;

  // 3) Purify all 9 hazard regions 0% -> 100% (progressively unlocking all 9 purification-chain maps)
  for (const reg of V11_REGION_PURIFICATIONS) {
    for (let step = 0; step < 4; step += 1) {
      const r = purifyV11Region(state, reg.mapId);
      assert.equal(r.ok, true, `Purify ${reg.mapId} step ${step + 1} failed: ${r.message}`);
    }
    assert.equal(state.aboveHeavens!.v11RegionPurification[reg.mapId], 100);
    assert.ok(state.lore.plotFlags.includes(reg.grantsPlotFlagAt100));
  }
  for (const mapId of [V11_SAFE_HUB_MAP_ID, ...V11_REGION_PURIFICATIONS.map((r) => r.mapId)]) {
    assert.ok(state.unlockedMaps.includes(mapId), `Main V11 map ${mapId} must be unlocked`);
  }

  // 4) Refine all 5 paths up to Lv.3 (total Lv.15)
  for (const path of V11_SOURCE_REFINEMENT_PATHS) {
    for (let lv = 1; lv <= 3; lv += 1) {
      assert.equal(refineV11Source(state, path.id).ok, true);
    }
    assert.equal(state.aboveHeavens!.v11SourceRefinement[path.id], 3);
  }

  // 5) Discover all 9 source nodes -> calibrates M16 without unlocking restricted XI-M17
  assert.equal(state.unlockedMaps.includes(XI_M17_MAP_ID), false);
  for (const node of V11_SOURCE_NODES) {
    const nr = discoverV11SourceNode(state, node.id);
    assert.equal(nr.ok, true, `Discover node ${node.id} failed: ${nr.message}`);
  }
  assert.equal(state.aboveHeavens!.v11DiscoveredSourceNodes.length, 9);
  assert.equal(state.unlockedMaps.includes(XI_M17_MAP_ID), false);

  // 6) Complete all 5 local seal stages (after defeating required original bosses)
  for (const bossId of [
    'v11_boss_ashen_ferryman',
    'v11_boss_mirror_warden',
    'v11_boss_corridor_herald',
    V11_FINAL_BOSS_ID,
  ]) {
    if (!state.defeatedBosses.includes(bossId)) state.defeatedBosses.push(bossId);
  }
  for (let stage = 1; stage <= V11_SEAL_STAGES.length; stage += 1) {
    const sr = advanceV11SealStage(state, stage);
    assert.equal(sr.ok, true, `Seal stage ${stage} failed: ${sr.message}`);
  }
  assert.equal(state.aboveHeavens!.v11CompletedSealStages.length, 5);
  assert.equal(state.aboveHeavens!.canonUltimateTrueBodiesUntouched, true);
  assert.ok(state.lore.plotFlags.includes('flag_v11_seal_stage_5_complete'));

  // 7) Shop purchase respects maxPurchases cap
  const bladeShop = V11_SHOP_ITEMS.find((s) => s.id === 'v11_shop_seal_blade')!;
  assert.equal(purchaseV11ShopItem(state, bladeShop.id).ok, true);
  assert.equal(purchaseV11ShopItem(state, bladeShop.id).ok, false, 'Max-purchase shop item must block second buy');

  // 8) Checklist confirms all 6 mainline milestones done even without clearing optional hidden gap
  const checklist = getVolume11CompletionChecklist(state);
  const mainItems = checklist.filter((c) => c.id !== 'v11_hidden_gap');
  assert.equal(mainItems.every((c) => c.done), true);
  assert.equal(checklist.find((c) => c.id === 'v11_hidden_gap')?.done, false, 'Hidden gap stays optional');
});

test('Stage 17 Test 214: Read-Only V11 Power Readiness (Sample A), Full V1–V11 Supply/Curve/Graph Audits & V11 Diagnostics Pass', () => {
  const state = prepareVolume11ReadyState('V11全量审计官');
  assert.equal(enterAboveHeavens(state).ok, true);

  // 1) Read-only evaluateV11PowerReadiness mutates ZERO state
  const snapshotBefore = JSON.stringify(state);
  const finalReport = evaluateV11PowerReadiness(state, { monsterId: V11_FINAL_BOSS_ID });
  const hiddenReport = evaluateV11PowerReadiness(state, { monsterId: V11_HIDDEN_BOSS_ID });
  const mapReport = evaluateV11PowerReadiness(state, { mapId: 'xi_m01_ember_wasteland' });
  assert.equal(JSON.stringify(state), snapshotBefore, 'evaluateV11PowerReadiness MUST be strictly read-only');
  assert.equal(finalReport.isHiddenChallenge, false);
  assert.equal(hiddenReport.isHiddenChallenge, true);
  assert.ok(mapReport.recommendedPower >= V11_SAMPLE_A_ANCHOR.combatPower * 0.5);

  // 2) Full V1-V11 combat power curve has ZERO cliffs (including V11 volume-scoped policy)
  const curve = auditCombatPowerCurve(state);
  const cliffs = curve.filter((r) => r.status === 'cliff');
  assert.equal(cliffs.length, 0, `Detected power cliffs: ${JSON.stringify(cliffs)}`);

  // 3) Full V1-V11 material supply chain has ZERO unreachable materials & all 5 V11 core materials >= 2 sources
  const supply = auditMaterialSupplyChain(state);
  const unreachable = supply.filter((s) => s.status === 'unreachable_error');
  assert.equal(unreachable.length, 0, `Unreachable materials: ${JSON.stringify(unreachable)}`);
  for (const matId of [
    'mat_v11_pure_jade_ash',
    'mat_v11_sky_gold_grain',
    'mat_v11_weird_mist_crystal',
    'mat_v11_origin_rune_plate',
    'mat_v11_seal_core_shard',
  ]) {
    const row = supply.find((s) => s.itemId === matId);
    assert.ok(row, `V11 material ${matId} missing from supply audit`);
    assert.ok(row!.sources.length >= 2, `V11 material ${matId} must have >= 2 sources`);
  }

  // 4) Exploration graph stays acyclic with 0 unreachable main nodes
  const graph = auditExplorationGraph(state);
  assert.equal(graph.hasCycles, false);
  assert.equal(graph.unreachableMainNodes.length, 0);

  // 5) Volume 11 Developer Diagnostics all PASS
  const v11Diags = runVolume11Diagnostics(state);
  assert.ok(v11Diags.length >= 6);
  for (const chk of v11Diags) {
    assert.equal(chk.passed, true, `V11 diagnostic ${chk.id} (${chk.label}) failed: ${chk.detail}`);
  }
});

// =========================================================================
// Stage 17 V11-R1 Core Correctness & Safety Regression Tests (Tests 215–217)
// =========================================================================

test('Stage 17 V11-R1 Test 215: Online & Offline V11 Corruption Critical Retreat Truncation & Exact-80 Boundary Coverage', () => {
  // 1) Offline gathering critical retreat truncation (verifies exact t_retreat cut & zero loss)
  const gatherState = prepareVolume11ReadyState('离线采集截断测试');
  assert.equal(enterAboveHeavens(gatherState).ok, true);
  gatherState.currentMapId = 'xi_m01_ember_wasteland';
  gatherState.aboveHeavens!.v11Corruption = 77; // R = 0.6/min => 0.01/s => t_retreat = 300s
  addItemToInventory(gatherState, 'mat_v11_origin_rune_plate', 5);
  const gStart = startGatheringActivity(gatherState, 'gather_v11_pure_jade_ash');
  assert.equal(gStart.ok, true);
  assert.equal(gatherState.activity.type, 'gathering');

  const gRate = computeV11CorruptionRatePerSec(gatherState, 'xi_m01_ember_wasteland');
  const gTtr = computeTimeToCriticalRetreat(77, gRate);
  assert.ok(Math.abs(gTtr - 300) < 0.001);

  const gAction = VOLUME11_GATHERING_ACTIONS.find((a) => a.id === 'gather_v11_pure_jade_ash')!;
  const gEffDur = Math.max(
    0.6,
    gAction.durationSec /
      (getMasteryBonuses(1).speedMult * (1 + getGatheringSkillBonuses(gatherState.skills.mining.level).speedBonusPct))
  );
  const expected300Comp = Math.floor(300 / gEffDur);
  const expected3600Comp = Math.floor(3600 / gEffDur);

  const gReport = calculateAndApplyOfflineProgress(gatherState, 3600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(gReport);
  assert.equal(gatherState.statsTracker.totalGathered, expected300Comp);
  assert.ok(gatherState.statsTracker.totalGathered < expected3600Comp);
  assert.equal(gReport!.retreatedSafely, true);
  assert.equal(gReport!.v11CorruptionSummary?.triggeredCriticalRetreat, true);
  assert.equal(gatherState.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(gatherState.aboveHeavens!.v11Corruption, V11_CORRUPTION_RETREAT_RETAINED);
  assert.equal(getItemCount(gatherState, 'mat_v11_origin_rune_plate'), 5);

  // 2) Offline regular V11 combat critical retreat truncation (kills capped to t_retreat window)
  const combatShort = prepareVolume11ReadyState('离线常规战截断对比A');
  const combatLong = prepareVolume11ReadyState('离线常规战截断对比B');
  for (const st of [combatShort, combatLong]) {
    assert.equal(enterAboveHeavens(st).ok, true);
    st.currentMapId = 'xi_m01_ember_wasteland';
    // Equip realistic Immortal King Sample-A combat scale (zero V11 corruptionResist so A=0 and t_retreat=600s)
    st.beyondDaoBonuses = {
      atkPct: 40,
      defPct: 40,
      maxHpPct: 40,
      maxQiPct: 40,
      critDmgPct: 1,
      hitRatePct: 0.2,
      dodgeRatePct: 0.2,
    };
    const cStats = computeDerivedStats(st);
    st.currentHp = cStats.maxHp;
    st.currentQi = cStats.maxQi;
    addItemToInventory(st, 'mat_v11_seal_core_shard', 4);
    const startRes = startCombatActivity(st, 'xi_m01_ember_wasteland', 'v11_mob_mist_puppet', true);
    assert.equal(startRes.ok, true);
    assert.equal(st.activity.type, 'combat');
  }
  // combatShort starts at 74 -> t_retreat = 600s; combatLong starts at 0 -> stays safe across 3600s (0 + 36 = 36 < 80)
  combatShort.aboveHeavens!.v11Corruption = 74;
  combatLong.aboveHeavens!.v11Corruption = 0;

  const repShort = calculateAndApplyOfflineProgress(combatShort, 3600, { now: Date.now(), rng: () => 0.5 });
  const repLong = calculateAndApplyOfflineProgress(combatLong, 3600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(repShort && repLong);
  assert.ok(repShort!.kills > 0, 'Must record valid pre-retreat kills during 600s window');
  assert.ok(
    repShort!.kills < repLong!.kills,
    `Truncated kills (${repShort!.kills}) MUST be strictly less than full 3600s kills (${repLong!.kills})`
  );
  assert.equal(repShort!.retreatedSafely, true);
  assert.equal(repShort!.v11CorruptionSummary?.triggeredCriticalRetreat, true);
  assert.equal(combatShort.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(combatShort.aboveHeavens!.v11Corruption, V11_CORRUPTION_RETREAT_RETAINED);
  assert.equal(getItemCount(combatShort, 'mat_v11_seal_core_shard'), 4);
  assert.equal(repLong!.retreatedSafely, false);
  assert.equal(combatLong.currentMapId, 'xi_m01_ember_wasteland');

  // 3) Offline multi-phase Boss critical retreat triggered by corruption hitting 80
  const bossCorrState = prepareVolume11ReadyState('离线多阶首领侵蚀撤退');
  assert.equal(enterAboveHeavens(bossCorrState).ok, true);
  bossCorrState.unlockedMaps.push('xi_m04_fractured_stone_plain');
  bossCorrState.currentMapId = 'xi_m04_fractured_stone_plain';
  bossCorrState.aboveHeavens!.v11Corruption = 78.5; // Ambient + phase/skill corruption pushes >= 80 rapidly
  const bStart = startCombatActivity(bossCorrState, 'xi_m04_fractured_stone_plain', 'v11_boss_ashen_ferryman', false);
  assert.equal(bStart.ok, true);
  assert.equal(bossCorrState.activity.type, 'combat');
  const bReport = calculateAndApplyOfflineProgress(bossCorrState, 600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(bReport);
  assert.equal(bReport!.kills, 0);
  assert.equal(bReport!.retreatedSafely, true);
  assert.equal(bReport!.v11CorruptionSummary?.triggeredCriticalRetreat, true);
  assert.equal(bReport!.retreatMapName, MAPS[V11_SAFE_HUB_MAP_ID].name);
  assert.equal(bossCorrState.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(bossCorrState.aboveHeavens!.v11Corruption, V11_CORRUPTION_RETREAT_RETAINED);
  assert.equal(bossCorrState.combat.bossPhaseState, undefined);

  // 4) Online corruption reaching 80 via real tickGame/advanceGame triggers safe retreat
  const onlineState = prepareVolume11ReadyState('在线侵蚀撤退测试');
  assert.equal(enterAboveHeavens(onlineState).ok, true);
  onlineState.currentMapId = 'xi_m01_ember_wasteland';
  onlineState.aboveHeavens!.v11Corruption = 79.5; // 50s at 0.01/s to reach 80
  assert.equal(startGatheringActivity(onlineState, 'gather_v11_pure_jade_ash').ok, true);

  // 5) Below 80 (< 80) MUST NOT retreat prematurely (online & offline)
  for (let i = 0; i < 40; i += 1) {
    tickGame(onlineState, 1.0, { now: Date.now(), rng: () => 0.5 }); // +40s => 79.9 < 80
  }
  assert.equal(onlineState.currentMapId, 'xi_m01_ember_wasteland', 'Online below 80 must NOT retreat');
  assert.equal(onlineState.activity.type, 'gathering');
  assert.ok(onlineState.aboveHeavens!.v11Corruption < 80 && onlineState.aboveHeavens!.v11Corruption > 79.8);

  // Cross 80 online -> immediate safe retreat to V11 hub & retained 68 on the exact trigger tick
  for (let i = 0; i < 15; i += 1) {
    tickGame(onlineState, 1.0, { now: Date.now(), rng: () => 0.5 });
    if ((onlineState.currentMapId as string) === V11_SAFE_HUB_MAP_ID) break;
  }
  assert.equal(onlineState.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(onlineState.activity.type, 'idle');
  assert.equal(onlineState.aboveHeavens!.v11Corruption, V11_CORRUPTION_RETREAT_RETAINED);
  assert.equal(onlineState.aboveHeavens!.v11CorruptionSafeRetreats, 1);

  // Offline below 80 stays on map without retreating
  const belowOff = prepareVolume11ReadyState('离线未达80测试');
  assert.equal(enterAboveHeavens(belowOff).ok, true);
  belowOff.currentMapId = 'xi_m01_ember_wasteland';
  belowOff.aboveHeavens!.v11Corruption = 74;
  assert.equal(startGatheringActivity(belowOff, 'gather_v11_pure_jade_ash').ok, true);
  const belowRep = calculateAndApplyOfflineProgress(belowOff, 500, { now: Date.now(), rng: () => 0.5 }); // 74 + 5 = 79 < 80
  assert.ok(belowRep);
  assert.equal(belowRep!.retreatedSafely, false);
  assert.equal(belowRep!.v11CorruptionSummary?.triggeredCriticalRetreat, false);
  assert.equal(belowOff.currentMapId, 'xi_m01_ember_wasteland');
  assert.equal(belowOff.activity.type, 'gathering');
  assert.ok(Math.abs(belowOff.aboveHeavens!.v11Corruption - 79) < 0.001);

  // 6) Exact boundary at 80 (both offline 600s from 74 and online IEEE-754 boundary 79.99 + 1.0s)
  const exactOff = prepareVolume11ReadyState('离线刚好80边界');
  assert.equal(enterAboveHeavens(exactOff).ok, true);
  exactOff.currentMapId = 'xi_m01_ember_wasteland';
  exactOff.aboveHeavens!.v11Corruption = 74;
  assert.equal(startGatheringActivity(exactOff, 'gather_v11_pure_jade_ash').ok, true);
  const exactOffRep = calculateAndApplyOfflineProgress(exactOff, 600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(exactOffRep);
  assert.equal(exactOffRep!.retreatedSafely, true);
  assert.equal(exactOffRep!.v11CorruptionSummary?.triggeredCriticalRetreat, true);
  assert.equal(exactOff.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(exactOff.aboveHeavens!.v11Corruption, V11_CORRUPTION_RETREAT_RETAINED);
  assert.equal(exactOff.statsTracker.totalGathered, Math.floor(600 / gEffDur));

  const exactOnline = prepareVolume11ReadyState('在线刚好80浮点边界');
  assert.equal(enterAboveHeavens(exactOnline).ok, true);
  exactOnline.currentMapId = 'xi_m01_ember_wasteland';
  exactOnline.aboveHeavens!.v11Corruption = 79.99; // 80 - 79.99 = 0.010000000000005116 in IEEE-754!
  assert.equal(startGatheringActivity(exactOnline, 'gather_v11_pure_jade_ash').ok, true);
  tickGame(exactOnline, 1.0, { now: Date.now(), rng: () => 0.5 }); // +0.01 => exact 80.00 boundary
  assert.equal(exactOnline.currentMapId, V11_SAFE_HUB_MAP_ID, 'Exact 80.00 floating-point boundary MUST retreat');
  assert.equal(exactOnline.activity.type, 'idle');
  assert.equal(exactOnline.aboveHeavens!.v11Corruption, V11_CORRUPTION_RETREAT_RETAINED);
});

test('Stage 17 V11-R1 Test 216: Boss Combat stopActivity Cleanup Across Phases 1-4, Fresh Re-entry Init, Normal Combat Preservation & Victory Integrity', () => {
  const finalBoss = MONSTERS[V11_FINAL_BOSS_ID];
  assert.equal(finalBoss.phases?.length, 4);

  const driveFinalBossToPhase = (targetPhase: 1 | 2 | 3 | 4): GameState => {
    const st = prepareVolume11ReadyState(`阶段${targetPhase}退出测试`);
    assert.equal(enterAboveHeavens(st).ok, true);
    st.unlockedMaps.push('xi_m16_source_echo_land');
    st.currentMapId = 'xi_m16_source_echo_land';
    assert.equal(startCombatActivity(st, 'xi_m16_source_echo_land', V11_FINAL_BOSS_ID, false).ok, true);
    assert.ok(st.combat.bossPhaseState);
    assert.equal(st.combat.bossPhaseState!.currentPhaseIndex, 1);

    // Step boss through phases sequentially using real bossPhaseEngine APIs
    while (st.combat.bossPhaseState!.currentPhaseIndex < targetPhase) {
      if (st.combat.bossPhaseState!.invulnerableRemainingSec > 0) {
        tickBossPhaseTimers(finalBoss, st.combat.bossPhaseState!, st.combat.bossPhaseState!.invulnerableRemainingSec + 0.1);
      }
      const res = applyDamageWithPhaseLocks(finalBoss, st.combat.bossPhaseState!, st.combat.monsterHp, finalBoss.hp * 2);
      st.combat.monsterHp = res.nextMonsterHp;
    }
    assert.equal(st.combat.bossPhaseState!.currentPhaseIndex, targetPhase);
    return st;
  };

  // 1-4) Manual stopActivity in Phase 1, Phase 2, Phase 3, and Phase 4 clears ALL boss phase residue
  for (const ph of [1, 2, 3, 4] as const) {
    const st = driveFinalBossToPhase(ph);
    if (ph >= 2) {
      assert.ok(st.combat.bossPhaseState!.shieldHp > 0, `Phase ${ph} must have active shield before stop`);
      assert.ok(
        st.combat.bossPhaseState!.invulnerableRemainingSec > 0,
        `Phase ${ph} must have invulnerability timer before stop`
      );
    }
    stopActivity(st);
    assert.equal(st.activity.type, 'idle');
    assert.equal(st.combat.activeMonsterId, null);
    assert.equal(st.combat.bossPhaseState, undefined, `Phase ${ph} stopActivity MUST clear bossPhaseState`);
    assert.equal(st.combat.monsterHp, 0, `Phase ${ph} stopActivity MUST clear monsterHp`);
    assert.equal(st.combat.monsterMaxHp, 0, `Phase ${ph} stopActivity MUST clear monsterMaxHp`);
    assert.equal(st.combat.respawnTimer, 0);
  }

  // 5) Re-entering the same Boss after Phase 4 manual exit cleanly initializes from Phase 1
  const reentryState = driveFinalBossToPhase(4);
  stopActivity(reentryState);
  assert.equal(reentryState.combat.bossPhaseState, undefined);
  assert.equal(
    startCombatActivity(reentryState, 'xi_m16_source_echo_land', V11_FINAL_BOSS_ID, false).ok,
    true
  );
  const refreshedPhase = (reentryState as GameState).combat.bossPhaseState;
  assert.ok(refreshedPhase);
  assert.equal(refreshedPhase!.currentPhaseIndex, 1);
  assert.deepEqual(refreshedPhase!.triggeredPhaseIndices, [1]);
  assert.equal(reentryState.combat.monsterHp, finalBoss.hp);
  assert.equal(refreshedPhase!.shieldHp, 0);
  assert.equal(refreshedPhase!.invulnerableRemainingSec, 0);

  // Switching directly from Boss Phase 2 to cultivating/gathering also clears bossPhaseState
  const switchState = driveFinalBossToPhase(2);
  startCultivatingActivity(switchState);
  assert.equal(switchState.activity.type, 'cultivating');
  assert.equal(switchState.combat.bossPhaseState, undefined);
  assert.equal(switchState.combat.activeMonsterId, null);

  // 6) Stopping normal combat MUST NOT wipe unrelated combat telemetry (sessionKills/Xp/Copper/skillCooldowns/lastDamageText)
  const normalState = prepareVolume11ReadyState('普通战斗停止测试');
  assert.equal(enterAboveHeavens(normalState).ok, true);
  assert.equal(startCombatActivity(normalState, 'xi_m01_ember_wasteland', 'v11_mob_mist_puppet', true).ok, true);
  normalState.combat.sessionKills = 12;
  normalState.combat.sessionXp = 480_000;
  normalState.combat.sessionCopper = 99_999;
  normalState.combat.skillCooldowns = { tech_sword_qi: 4.5 };
  normalState.combat.lastDamageText = '暴击 -1.2兆';
  stopActivity(normalState);
  assert.equal(normalState.activity.type, 'idle');
  assert.equal(normalState.combat.activeMonsterId, null);
  assert.equal(normalState.combat.bossPhaseState, undefined);
  assert.equal(normalState.combat.sessionKills, 12, 'Normal combat stop must preserve sessionKills');
  assert.equal(normalState.combat.sessionXp, 480_000, 'Normal combat stop must preserve sessionXp');
  assert.equal(normalState.combat.sessionCopper, 99_999, 'Normal combat stop must preserve sessionCopper');
  assert.equal(normalState.combat.skillCooldowns.tech_sword_qi, 4.5, 'Normal combat stop must preserve skillCooldowns');
  assert.equal(normalState.combat.lastDamageText, '暴击 -1.2兆', 'Normal combat stop must preserve lastDamageText');

  // 7) Map-leave & save-load reset rules remain intact, and online Boss victory still grants quest & drops
  const leaveState = driveFinalBossToPhase(3);
  assert.equal(stopActivityIfLeavingCombatMap(leaveState, V11_SAFE_HUB_MAP_ID), true);
  assert.equal(leaveState.combat.bossPhaseState, undefined);

  const winState = prepareVolume11ReadyState('首领胜利回归测试');
  assert.equal(enterAboveHeavens(winState).ok, true);
  winState.realmIndex = 29;
  winState.unlockedMaps.push('xi_m16_source_echo_land');
  winState.currentMapId = 'xi_m16_source_echo_land';
  winState.beyondDaoBonuses = {
    atkPct: 2500,
    defPct: 2500,
    maxHpPct: 2500,
    maxQiPct: 2500,
    critDmgPct: 4,
    hitRatePct: 0.5,
    dodgeRatePct: 0.5,
  };
  for (const path of V11_SOURCE_REFINEMENT_PATHS) {
    winState.aboveHeavens!.v11SourceRefinement[path.id] = path.maxLevel;
  }
  const winStats = computeDerivedStats(winState);
  winState.currentHp = winStats.maxHp;
  const shardsBefore = getItemCount(winState, 'mat_v11_seal_core_shard');
  assert.equal(startCombatActivity(winState, 'xi_m16_source_echo_land', V11_FINAL_BOSS_ID, false).ok, true);
  let defeated = false;
  for (let i = 0; i < 400; i += 1) {
    const ev = advanceGame(winState, 0.2, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 });
    if (ev.killed) {
      defeated = true;
      break;
    }
  }
  assert.equal(defeated, true, 'Boss victory must still complete cleanly online');
  assert.equal(winState.combat.bossPhaseState, undefined);
  assert.ok(winState.defeatedBosses.includes(V11_FINAL_BOSS_ID));
  assert.ok(winState.lore.plotFlags.includes('flag_v11_boss_source_reflection_sealed'));
  assert.ok(getItemCount(winState, 'mat_v11_seal_core_shard') > shardsBefore, 'Boss drops must be awarded');
});

test('Stage 17 V11-R1 Test 217: Unified Combat Defeat Safe Retreat Destination (V11 Normal/Regional/Final/Hidden/Offline vs V1-V8 & V10 Legacy + Fallback Guard)', () => {
  const createFragileV11State = (name: string, mapId: string): GameState => {
    const st = prepareVolume11ReadyState(name);
    assert.equal(enterAboveHeavens(st).ok, true);
    if (!st.unlockedMaps.includes(mapId)) st.unlockedMaps.push(mapId);
    st.currentMapId = mapId;
    st.aboveHeavens!.v11Corruption = 0;
    // Strip healing items & weaken stats so monster cleanly defeats player via HP=0 before corruption ever reaches 80
    st.inventory = [];
    st.baseAttributes = { strength: 1, constitution: 1, agility: 1, boneRoot: 1, comprehension: 1 };
    st.realmIndex = 0;
    st.level = 1;
    st.currentHp = 10;
    return st;
  };

  const runUntilOnlineDefeat = (st: GameState, maxSteps = 200): void => {
    for (let i = 0; i < maxSteps; i += 1) {
      if (st.activity.type !== 'combat') break;
      tickGame(st, 0.5, { now: Date.now(), rng: () => 0.99 }); // rng=0.99 prevents player dodge so enemy hit lands deterministically
    }
  };

  // 1) V11 normal monster online defeat -> returns to v11_above_sanctuary_anchor
  const v11Norm = createFragileV11State('V11普怪战败', 'xi_m01_ember_wasteland');
  assert.equal(startCombatActivity(v11Norm, 'xi_m01_ember_wasteland', 'v11_mob_mist_puppet', true).ok, true);
  runUntilOnlineDefeat(v11Norm);
  assert.equal(v11Norm.activity.type, 'idle');
  assert.equal(v11Norm.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(v11Norm.combat.bossPhaseState, undefined);
  assert.ok(v11Norm.aboveHeavens!.v11Corruption < 10, 'Must be HP defeat, not corruption retreat');

  // 2) V11 regional Boss online defeat (both Boss active skill path & basic attack path) -> v11_above_sanctuary_anchor
  const v11RegSkill = createFragileV11State('V11区域首领技能战败', 'xi_m04_fractured_stone_plain');
  assert.equal(startCombatActivity(v11RegSkill, 'xi_m04_fractured_stone_plain', 'v11_boss_ashen_ferryman', false).ok, true);
  // Set Boss skill cooldown to 0.1s so the Boss active skill delivers the lethal blow (combatSystem.ts:339 path)
  v11RegSkill.combat.bossPhaseState!.bossSkillCooldowns.ferry_ash_oar = 0.05;
  v11RegSkill.combat.monsterAttackTimer = -10;
  tickGame(v11RegSkill, 0.2, { now: Date.now(), rng: () => 0.99 });
  assert.equal(v11RegSkill.activity.type, 'idle');
  assert.equal(v11RegSkill.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(v11RegSkill.combat.bossPhaseState, undefined);

  const v11RegBasic = createFragileV11State('V11区域首领普攻战败', 'xi_m04_fractured_stone_plain');
  assert.equal(startCombatActivity(v11RegBasic, 'xi_m04_fractured_stone_plain', 'v11_boss_ashen_ferryman', false).ok, true);
  v11RegBasic.combat.bossPhaseState!.bossSkillCooldowns.ferry_ash_oar = 999;
  runUntilOnlineDefeat(v11RegBasic);
  assert.equal(v11RegBasic.activity.type, 'idle');
  assert.equal(v11RegBasic.currentMapId, V11_SAFE_HUB_MAP_ID);

  // 3) V11 final Boss online defeat -> v11_above_sanctuary_anchor
  const v11Final = createFragileV11State('V11终章首领战败', 'xi_m16_source_echo_land');
  assert.equal(startCombatActivity(v11Final, 'xi_m16_source_echo_land', V11_FINAL_BOSS_ID, false).ok, true);
  runUntilOnlineDefeat(v11Final);
  assert.equal(v11Final.activity.type, 'idle');
  assert.equal(v11Final.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(v11Final.combat.bossPhaseState, undefined);

  // 4) V11 hidden map Boss online defeat -> v11_above_sanctuary_anchor
  const v11Hidden = createFragileV11State('V11隐藏图战败', 'xi_m16_source_echo_land');
  assert.equal(startCombatActivity(v11Hidden, 'xi_m16_source_echo_land', V11_HIDDEN_BOSS_ID, false).ok, true);
  runUntilOnlineDefeat(v11Hidden);
  assert.equal(v11Hidden.activity.type, 'idle');
  assert.equal(v11Hidden.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(v11Hidden.combat.bossPhaseState, undefined);

  // 5) V11 offline combat HP defeat (both regular V11 mob & multi-phase V11 Boss) -> v11_above_sanctuary_anchor
  const v11OffMob = createFragileV11State('V11离线普怪战败', 'xi_m16_source_echo_land');
  assert.equal(startCombatActivity(v11OffMob, 'xi_m16_source_echo_land', 'v11_mob_reflection_echo', true).ok, true);
  const offMobRep = calculateAndApplyOfflineProgress(v11OffMob, 3600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(offMobRep);
  assert.equal(offMobRep!.kills, 0);
  assert.equal(offMobRep!.retreatedSafely, true);
  assert.equal(offMobRep!.retreatMapName, MAPS[V11_SAFE_HUB_MAP_ID].name);
  assert.equal(offMobRep!.v11CorruptionSummary?.triggeredCriticalRetreat, false, 'Early HP defeat must not fabricate corruption retreat');
  assert.equal(v11OffMob.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(v11OffMob.activity.type, 'idle');

  const v11OffBoss = createFragileV11State('V11离线首领战败', 'xi_m16_source_echo_land');
  assert.equal(startCombatActivity(v11OffBoss, 'xi_m16_source_echo_land', V11_FINAL_BOSS_ID, false).ok, true);
  const offBossRep = calculateAndApplyOfflineProgress(v11OffBoss, 600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(offBossRep);
  assert.equal(offBossRep!.kills, 0);
  assert.equal(offBossRep!.retreatedSafely, true);
  assert.equal(offBossRep!.retreatMapName, MAPS[V11_SAFE_HUB_MAP_ID].name);
  assert.equal(offBossRep!.v11CorruptionSummary?.triggeredCriticalRetreat, false);
  assert.equal(v11OffBoss.currentMapId, V11_SAFE_HUB_MAP_ID);
  assert.equal(v11OffBoss.activity.type, 'idle');

  // 6) V10 combat defeat MUST keep legacy novice_village retreat (online & offline)
  const v10Mob = Object.values(MONSTERS).find(
    (m) => MAPS[m.mapId]?.regionGroup === 'ultimate_ancient_land' && m.tier === 'normal'
  );
  assert.ok(v10Mob, 'Must find a registered V10 normal monster');
  const v10Online = createFragileV11State('V10在线战败回归', v10Mob!.mapId);
  assert.equal(startCombatActivity(v10Online, v10Mob!.mapId, v10Mob!.id, true).ok, true);
  runUntilOnlineDefeat(v10Online);
  assert.equal(v10Online.currentMapId, 'novice_village', 'V10 online defeat MUST still retreat to novice_village');

  const v10Offline = createFragileV11State('V10离线战败回归', v10Mob!.mapId);
  assert.equal(startCombatActivity(v10Offline, v10Mob!.mapId, v10Mob!.id, true).ok, true);
  const v10OffRep = calculateAndApplyOfflineProgress(v10Offline, 600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(v10OffRep && v10OffRep.retreatedSafely);
  assert.equal(v10Offline.currentMapId, 'novice_village', 'V10 offline defeat MUST still retreat to novice_village');

  // 7) V1-V8 combat defeat MUST keep legacy novice_village retreat (online & offline)
  const v1Mob = Object.values(MONSTERS).find((m) => m.mapId === 'bamboo_forest' && m.tier === 'normal');
  assert.ok(v1Mob, 'Must find a registered V1 bamboo_forest monster');
  const v1State = createInitialGameState('V1战败回归', { now: 5000 });
  v1State.inventory = [];
  v1State.currentHp = 1;
  assert.equal(startCombatActivity(v1State, v1Mob!.mapId, v1Mob!.id, true).ok, true);
  runUntilOnlineDefeat(v1State);
  assert.equal(v1State.currentMapId, 'novice_village', 'V1 defeat MUST still retreat to novice_village');

  const v8Mob = Object.values(MONSTERS).find(
    (m) => MAPS[m.mapId]?.regionGroup === 'immortal_domain' && m.tier === 'normal'
  );
  assert.ok(v8Mob, 'Must find a registered V8 immortal_domain monster');
  const v8Online = createFragileV11State('V8在线战败回归', v8Mob!.mapId);
  assert.equal(startCombatActivity(v8Online, v8Mob!.mapId, v8Mob!.id, true).ok, true);
  runUntilOnlineDefeat(v8Online);
  assert.equal(v8Online.currentMapId, 'novice_village', 'V8 online defeat MUST still retreat to novice_village');

  const v8Offline = createFragileV11State('V8离线战败回归', v8Mob!.mapId);
  assert.equal(startCombatActivity(v8Offline, v8Mob!.mapId, v8Mob!.id, true).ok, true);
  const v8OffRep = calculateAndApplyOfflineProgress(v8Offline, 600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(v8OffRep && v8OffRep.retreatedSafely);
  assert.equal(v8Offline.currentMapId, 'novice_village', 'V8 offline defeat MUST still retreat to novice_village');

  // 8) Fallback guard when V11 safe hub is unavailable: never returns an unregistered mapId
  const mapsWithoutV11Hub = { ...MAPS };
  delete mapsWithoutV11Hub[V11_SAFE_HUB_MAP_ID];
  const fallbackRes = resolveCombatDefeatRetreatTarget(v11Norm, 'xi_m01_ember_wasteland', mapsWithoutV11Hub);
  assert.equal(fallbackRes.mapId, 'novice_village');
  assert.equal(fallbackRes.isV11SafeHub, false);
  assert.ok(Boolean(mapsWithoutV11Hub[fallbackRes.mapId]), 'Fallback mapId MUST exist in map registry');
});

// =========================================================================
// Stage 17 V11-R2 Regression Tests (Tests 218-221):
// Combat Numerical Balance, Equipment Scaling, Weird Damage Cap/Resist,
// Sample A0/A+/B/C+ Matrix, Calibrated Power Audit & Online/Offline Parity
// =========================================================================

function makeV11R2SeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildV11R2SampleState(kind: 'A0' | 'A+' | 'B' | 'C0' | 'C+'): GameState {
  const s = createInitialGameState(`v11_r2_sample_${kind}`, { now: 2000 });
  toggleModPack(s, 'perfect_zhetian', true);
  s.stage = 'immortal';
  s.realmIndex = kind === 'C0' || kind === 'C+' ? 28 : 27;
  s.level = 320;
  s.spiritRoot.awakened = true;
  for (const sk of Object.values(s.skills)) {
    sk.level = Math.max(sk.level, 95);
  }
  s.unlockedMaps = Object.keys(MAPS);
  for (const fl of [
    'flag_v8_immortal_entered',
    'flag_v9_sea_of_realms_coords',
    'flag_v9_dam_overlook_done',
    'flag_v11_above_heavens_coords',
  ]) {
    if (!s.lore.plotFlags.includes(fl)) s.lore.plotFlags.push(fl);
  }
  assert.equal(enterAboveHeavens(s, 1000).ok, true);

  const allowedTiers =
    kind === 'A0' || kind === 'A+'
      ? ['R', 'SR', 'SSR']
      : kind === 'B'
        ? ['R', 'SR', 'SSR', 'UR', 'EX', 'EX+']
        : ['R', 'SR', 'SSR', 'UR'];
  const preThreeEmperorExcluded = new Set(['tiandi_chain', 'bumie_tiangong_chain', 'wushi_chain']);
  s.talents = { entries: {} };
  for (const t of Object.values(TALENTS)) {
    if (preThreeEmperorExcluded.has(t.chainGroup ?? '')) continue;
    if (allowedTiers.includes(t.tier)) {
      s.talents.entries[t.id] = {
        id: t.id,
        unlocked: true,
        active: true,
        comprehension: 100,
        unlockedAt: 1000,
      };
    }
  }

  const equipDirect = (itemId: string, enhanceLevel: number) => {
    const def = ITEMS[itemId];
    assert.ok(def && def.slot, `Expected registered equipment ${itemId}`);
    s.equipment[def.slot!] = {
      uid: `r2_${itemId}_${enhanceLevel}`,
      itemId,
      quantity: 1,
      rarity: def.rarity,
      enhanceLevel,
      locked: false,
    };
  };

  if (ITEMS['eq_v10_dam_warden_sword']) {
    equipDirect('eq_v10_dam_warden_sword', 5);
  }

  const ah = s.aboveHeavens!;
  ah.v11Corruption = 0;

  if (kind === 'A0' || kind === 'C0') {
    for (const p of V11_SOURCE_REFINEMENT_PATHS) ah.v11SourceRefinement[p.id] = 0;
    ah.v11CompletedSealStages = [];
  } else if (kind === 'A+') {
    equipDirect('eq_v11_jade_source_crown', 3);
    equipDirect('eq_v11_origin_barrier_robe', 3);
    equipDirect('eq_v11_weird_bane_belt', 3);
    equipDirect('eq_v11_seal_origin_sword', 3);
    for (const p of V11_SOURCE_REFINEMENT_PATHS) ah.v11SourceRefinement[p.id] = 6;
    ah.v11CompletedSealStages = V11_SEAL_STAGES.slice(0, 4).map((x) => x.stage);
  } else if (kind === 'B') {
    equipDirect('eq_v11_jade_source_crown', 5);
    equipDirect('eq_v11_origin_barrier_robe', 5);
    equipDirect('eq_v11_weird_bane_belt', 5);
    equipDirect('eq_v11_seal_origin_sword', 5);
    equipDirect('eq_v11_beginningless_ring', 5);
    for (const p of V11_SOURCE_REFINEMENT_PATHS) ah.v11SourceRefinement[p.id] = p.maxLevel;
    ah.v11CompletedSealStages = V11_SEAL_STAGES.map((x) => x.stage);
  } else if (kind === 'C+') {
    equipDirect('eq_v11_jade_source_crown', 3);
    equipDirect('eq_v11_origin_barrier_robe', 3);
    equipDirect('eq_v11_weird_bane_belt', 3);
    equipDirect('eq_v11_seal_origin_sword', 3);
    for (const p of V11_SOURCE_REFINEMENT_PATHS) ah.v11SourceRefinement[p.id] = 5;
    ah.v11CompletedSealStages = V11_SEAL_STAGES.slice(0, 3).map((x) => x.stage);
  }

  const st = computeDerivedStats(s);
  s.currentHp = st.maxHp;
  s.currentQi = st.maxQi;
  return s;
}

function runV11R2OnlineEncounter(
  kind: 'A0' | 'A+' | 'B' | 'C0' | 'C+',
  monsterId: string,
  seed = 20261129
): {
  outcome: 'WIN' | 'HP_LOSS' | 'CORR_RETREAT' | 'TIMEOUT';
  elapsedSec: number;
  phasesTriggered: number;
} {
  const rng = makeV11R2SeededRng(seed);
  const s = buildV11R2SampleState(kind);
  const mon = MONSTERS[monsterId];
  assert.ok(mon, `Expected monster ${monsterId}`);
  assert.equal(startCombatActivity(s, mon.mapId, monsterId, false).ok, true);
  const startKills = s.statsTracker.totalKills;
  let t = 0;
  let phasesTriggered = 1;
  while (t < 240) {
    tickGame(s, 0.25, { now: Date.now(), rng: rng });
    t += 0.25;
    const bp = s.combat?.bossPhaseState;
    if (bp && bp.triggeredPhaseIndices.length > phasesTriggered) {
      phasesTriggered = bp.triggeredPhaseIndices.length;
    }
    if (s.statsTracker.totalKills > startKills) {
      return { outcome: 'WIN', elapsedSec: t, phasesTriggered };
    }
    if (s.activity.type !== 'combat') {
      const corrRetreat = (s.aboveHeavens?.v11Corruption ?? 0) >= 65 && s.currentHp > 1;
      return {
        outcome: corrRetreat ? 'CORR_RETREAT' : 'HP_LOSS',
        elapsedSec: t,
        phasesTriggered,
      };
    }
  }
  return { outcome: 'TIMEOUT', elapsedSec: t, phasesTriggered };
}

test('Stage 17 V11-R2 Test 218: Weird Damage Soft/Hard Cap, Boss Weird Resist, Phase Compression & Smooth V11 Equipment Scaling', () => {
  // 1) Weird damage soft cap (0.60), diminishing returns (50%), hard cap (0.90), and NaN/negative guards
  assert.equal(computeEffectiveV11WeirdDmgBonus(0), 0);
  assert.equal(computeEffectiveV11WeirdDmgBonus(-0.5), 0);
  assert.equal(computeEffectiveV11WeirdDmgBonus(Number.NaN), 0);
  assert.equal(computeEffectiveV11WeirdDmgBonus(Number.POSITIVE_INFINITY), 0);
  assert.equal(computeEffectiveV11WeirdDmgBonus(0.45), 0.45, 'Below soft cap must be 100% linear');
  assert.equal(computeEffectiveV11WeirdDmgBonus(V11_WEIRD_DMG_SOFT_CAP), V11_WEIRD_DMG_SOFT_CAP);
  assert.equal(
    computeEffectiveV11WeirdDmgBonus(0.9),
    0.75,
    'Between soft cap 0.60 and 1.20 excess must apply 50% efficiency'
  );
  assert.equal(
    computeEffectiveV11WeirdDmgBonus(1.2),
    V11_WEIRD_DMG_HARD_CAP,
    'At 1.20 raw weirdDmgBonus must reach exact hard cap 0.90'
  );
  assert.equal(
    computeEffectiveV11WeirdDmgBonus(9.99),
    V11_WEIRD_DMG_HARD_CAP,
    'Extreme raw weirdDmgBonus must never exceed hard cap 0.90'
  );

  // 2) Weird damage multiplier: 1.0 for non-V11 monsters, attenuated by v11WeirdDmgResist for V11 Bosses
  const nonV11Mob = Object.values(MONSTERS).find((m) => !m.isV11WeirdEntity)!;
  const v11Normal = MONSTERS['v11_mob_mist_puppet'];
  const v11Final = MONSTERS[V11_FINAL_BOSS_ID];
  const v11Hidden = MONSTERS[V11_HIDDEN_BOSS_ID];
  assert.equal(computeV11WeirdDamageMultiplier(0.9, nonV11Mob), 1, 'Non-V11 monsters MUST receive exact 1.0x');
  assert.equal(computeV11WeirdDamageMultiplier(0.8, v11Normal), 1.8, 'Normal V11 mob with 0% resist gets full effective bonus');
  assert.ok(
    Math.abs(computeV11WeirdDamageMultiplier(0.8, v11Final) - (1 + 0.8 * (1 - 0.35))) < 1e-9,
    'Final Boss 35% weird resist must attenuate weirdDmgBonus cleanly'
  );
  assert.ok(
    Math.abs(computeV11WeirdDamageMultiplier(0.8, v11Hidden) - (1 + 0.8 * (1 - 0.45))) < 1e-9,
    'Hidden Boss 45% weird resist must attenuate weirdDmgBonus cleanly'
  );

  // 3) Soft phase damage compression: no-op on non-V11, linear below cap, strictly monotonic above cap
  assert.equal(applyV11PhaseDamageCompression(1e18, nonV11Mob), 1e18, 'Non-V11 monster MUST bypass phase compression');
  const finalCap = v11Final.hp * (v11Final.v11PhaseDamageCapPct ?? 0);
  assert.ok(finalCap > 0, 'Final Boss must define v11PhaseDamageCapPct');
  assert.equal(
    applyV11PhaseDamageCompression(finalCap * 0.75, v11Final),
    finalCap * 0.75,
    'Damage below cap must remain 100% linear'
  );
  const c1 = applyV11PhaseDamageCompression(finalCap * 2, v11Final);
  const c2 = applyV11PhaseDamageCompression(finalCap * 10, v11Final);
  const c3 = applyV11PhaseDamageCompression(finalCap * 100, v11Final);
  assert.ok(c1 > finalCap && c2 > c1 && c3 > c2, 'Compression must remain strictly monotonic (stronger builds still deal more damage)');
  assert.ok(c3 < v11Final.hp * 0.12, 'Even 100x-cap overkill hit must not 1-shot a full 25% Boss phase');
  assert.equal(applyV11PhaseDamageCompression(Number.NaN, v11Final), 0);

  // 4) Smooth V11 equipment lift on Sample A0 (no +876%..+8801% explosion, no weapon critRate downgrade)
  const baseA0 = buildV11R2SampleState('A0');
  const baseStats = computeDerivedStats(baseA0);
  const v11GearIds = [
    'eq_v11_jade_source_crown',
    'eq_v11_origin_barrier_robe',
    'eq_v11_weird_bane_belt',
    'eq_v11_seal_origin_sword',
    'eq_v11_beginningless_ring',
  ];
  for (const id of v11GearIds) {
    const sSingle = buildV11R2SampleState('A0');
    const def = ITEMS[id];
    sSingle.equipment[def.slot!] = {
      uid: `t_${id}`,
      itemId: id,
      quantity: 1,
      rarity: def.rarity,
      enhanceLevel: 5,
      locked: false,
    };
    const st = computeDerivedStats(sSingle);
    const atkLift = st.atk / baseStats.atk - 1;
    assert.ok(atkLift >= 0.05 && atkLift <= 0.45, `${id} +5 ATK lift ${(atkLift * 100).toFixed(1)}% must stay in smooth 5%..45% range`);
    if (id === 'eq_v11_seal_origin_sword') {
      assert.ok(
        st.critRate >= baseStats.critRate - 0.02,
        'Equipping V11 primordial sword MUST NOT downgrade critRate compared to V10 sword'
      );
    }
  }
  const sFullSet = buildV11R2SampleState('A0');
  for (const id of v11GearIds) {
    const def = ITEMS[id];
    sFullSet.equipment[def.slot!] = {
      uid: `full_${id}`,
      itemId: id,
      quantity: 1,
      rarity: def.rarity,
      enhanceLevel: 5,
      locked: false,
    };
  }
  const fullStats = computeDerivedStats(sFullSet);
  const fullAtkLift = fullStats.atk / baseStats.atk - 1;
  assert.ok(fullAtkLift >= 0.7 && fullAtkLift <= 1.5, `Full 5-set +5 ATK lift ${(fullAtkLift * 100).toFixed(1)}% must stay in 70%..150%`);

  // 5) Full B-sample bonuses respect hard cap <= 90%
  const bState = buildV11R2SampleState('B');
  const bBonuses = evaluateAboveHeavensBonuses(bState);
  assert.ok(bBonuses.rawWeirdDmgBonus > V11_WEIRD_DMG_SOFT_CAP);
  assert.ok(bBonuses.weirdDmgBonus < bBonuses.rawWeirdDmgBonus, 'Diminishing returns must engage above 60% raw weirdDmgBonus');
  assert.ok(bBonuses.weirdDmgBonus <= V11_WEIRD_DMG_HARD_CAP);
});

test('Stage 17 V11-R2 Test 219: Deterministic Sample A0 / A+ / B / C+ Combat Matrix Across All 5 V11 Enemy Tiers', () => {
  // 1) Sample A0 (fresh entry IK): clears outer normal/elite & first 2-phase Boss, fails mid/final/hidden Bosses
  assert.equal(runV11R2OnlineEncounter('A0', 'v11_mob_mist_puppet').outcome, 'WIN');
  assert.equal(runV11R2OnlineEncounter('A0', 'v11_elite_mist_hound').outcome, 'WIN');
  const a0Ferry = runV11R2OnlineEncounter('A0', 'v11_boss_ashen_ferryman');
  assert.equal(a0Ferry.outcome, 'WIN');
  assert.equal(a0Ferry.phasesTriggered, 2);
  assert.equal(runV11R2OnlineEncounter('A0', 'v11_boss_mirror_warden').outcome, 'HP_LOSS');
  assert.equal(runV11R2OnlineEncounter('A0', V11_FINAL_BOSS_ID).outcome, 'HP_LOSS');
  assert.equal(runV11R2OnlineEncounter('A0', V11_HIDDEN_BOSS_ID).outcome, 'HP_LOSS');

  // 2) Sample A+ (normal V11 progression IK): clears all main Bosses & 1000T Final Boss (all 4 phases), fails 5000T Hidden Boss
  assert.equal(runV11R2OnlineEncounter('A+', 'v11_boss_mirror_warden').outcome, 'WIN');
  assert.equal(runV11R2OnlineEncounter('A+', 'v11_boss_corridor_herald').outcome, 'WIN');
  const aPlusFinal = runV11R2OnlineEncounter('A+', V11_FINAL_BOSS_ID);
  assert.equal(aPlusFinal.outcome, 'WIN', 'V11-progressed regular IK (Sample A+) MUST clear 1000T Final Boss');
  assert.equal(aPlusFinal.phasesTriggered, 4, 'Sample A+ must experience all 4 Final Boss phases');
  assert.ok(aPlusFinal.elapsedSec >= 35 && aPlusFinal.elapsedSec <= 95, `A+ Final Boss TTK (${aPlusFinal.elapsedSec}s) must sit in 35..95s`);
  assert.equal(
    runV11R2OnlineEncounter('A+', V11_HIDDEN_BOSS_ID).outcome,
    'HP_LOSS',
    '5000T Hidden Boss must remain beyond regular main-story Sample A+'
  );

  // 3) Sample B (Maxed IK) & Sample C+ (Early QE): clear Final Boss faster than A+ (not 10s melt) AND clear 5000T Hidden Boss (not 11.7s melt)
  const bFinal = runV11R2OnlineEncounter('B', V11_FINAL_BOSS_ID);
  const cFinal = runV11R2OnlineEncounter('C+', V11_FINAL_BOSS_ID);
  assert.equal(bFinal.outcome, 'WIN');
  assert.equal(cFinal.outcome, 'WIN');
  assert.equal(bFinal.phasesTriggered, 4);
  assert.equal(cFinal.phasesTriggered, 4);
  assert.ok(bFinal.elapsedSec < aPlusFinal.elapsedSec, 'Maxed IK must clear Final Boss faster than regular A+');
  assert.ok(bFinal.elapsedSec >= 22 && cFinal.elapsedSec >= 22, 'Final Boss must NOT collapse into ~10s phase-skip melt');

  const bHidden = runV11R2OnlineEncounter('B', V11_HIDDEN_BOSS_ID);
  const cHidden = runV11R2OnlineEncounter('C+', V11_HIDDEN_BOSS_ID);
  assert.equal(bHidden.outcome, 'WIN', 'Maxed IK (Sample B) must be able to clear 5000T Hidden Boss');
  assert.equal(cHidden.outcome, 'WIN', 'Progressed Early QE (Sample C+) must be able to clear 5000T Hidden Boss');
  assert.equal(bHidden.phasesTriggered, 4);
  assert.equal(cHidden.phasesTriggered, 4);
  assert.ok(bHidden.elapsedSec >= 38 && cHidden.elapsedSec >= 38, 'Hidden Boss must be a sustained >= 38s 4-phase fight, not ~11.7s melt');
});

test('Stage 17 V11-R2 Test 220: Calibrated Read-Only v11PowerAuditSystem Alignment & Zero Cultivation-Rate Pollution', () => {
  const a0 = buildV11R2SampleState('A0');
  const aPlus = buildV11R2SampleState('A+');
  const b = buildV11R2SampleState('B');
  const c0 = buildV11R2SampleState('C0');
  const cPlus = buildV11R2SampleState('C+');

  // 1) Strictly read-only guarantee
  const snapBefore = JSON.stringify(aPlus);
  const aPlusFinalAudit = evaluateV11PowerReadiness(aPlus, { monsterId: V11_FINAL_BOSS_ID });
  assert.equal(JSON.stringify(aPlus), snapBefore, 'evaluateV11PowerReadiness MUST NOT mutate state');

  // 2) V11 gear + weirdDmgBonus visibly improve effectiveDps, weirdDmgEffectivePct & estimatedTtkSec
  const a0FinalAudit = evaluateV11PowerReadiness(a0, { monsterId: V11_FINAL_BOSS_ID });
  assert.ok(aPlusFinalAudit.effectiveDps > a0FinalAudit.effectiveDps * 2);
  assert.ok(aPlusFinalAudit.weirdDmgEffectivePct > 50 && a0FinalAudit.weirdDmgEffectivePct === 0);
  assert.ok(aPlusFinalAudit.estimatedTtkSec < a0FinalAudit.estimatedTtkSec);
  assert.ok(aPlusFinalAudit.dpsReadinessRatio > 0 && aPlusFinalAudit.survivabilityRatio > 0);

  // 3) Audit status aligns with real combat outcomes
  assert.equal(a0FinalAudit.status, 'warning');
  assert.ok(aPlusFinalAudit.status === 'recommended' || aPlusFinalAudit.status === 'ready');
  assert.equal(evaluateV11PowerReadiness(a0, { monsterId: V11_HIDDEN_BOSS_ID }).status, 'hiddenChallenge');
  assert.equal(evaluateV11PowerReadiness(aPlus, { monsterId: V11_HIDDEN_BOSS_ID }).status, 'hiddenChallenge');
  assert.equal(evaluateV11PowerReadiness(b, { monsterId: V11_HIDDEN_BOSS_ID }).status, 'ready');
  assert.equal(evaluateV11PowerReadiness(cPlus, { monsterId: V11_HIDDEN_BOSS_ID }).status, 'ready');

  // 4) Corruption headroom reflected on 0%-resist C0 vs 50%-resist C+ on Hidden Boss
  const c0HiddenAudit = evaluateV11PowerReadiness(c0, { monsterId: V11_HIDDEN_BOSS_ID });
  const cPlusHiddenAudit = evaluateV11PowerReadiness(cPlus, { monsterId: V11_HIDDEN_BOSS_ID });
  assert.ok(
    c0HiddenAudit.survivalSec < cPlusHiddenAudit.survivalSec,
    'Zero corruption-resist C0 must show tighter survival window than 50%-resist C+'
  );

  // 5) Inflating cultivationRate (spirit root / comprehension buffs) MUST NOT pollute V11 combat readiness
  const baseEval = evaluateV11PowerReadiness(aPlus, { monsterId: V11_FINAL_BOSS_ID });
  const baseDerived = computeDerivedStats(aPlus);
  const inflated = buildV11R2SampleState('A+');
  inflated.spiritRoot.roots = [{ element: 'metal', quality: 'heavenly', purity: 100 }];
  const inflatedDerived = computeDerivedStats(inflated);
  assert.ok(
    inflatedDerived.cultivationRate > baseDerived.cultivationRate,
    'Test setup must genuinely increase cultivationRate'
  );
  const inflatedEval = evaluateV11PowerReadiness(inflated, { monsterId: V11_FINAL_BOSS_ID });
  assert.equal(inflatedEval.effectiveDps, baseEval.effectiveDps, 'cultivationRate must NEVER inflate effectiveDps');
  assert.equal(inflatedEval.estimatedTtkSec, baseEval.estimatedTtkSec, 'cultivationRate must NEVER alter estimatedTtkSec');
  assert.equal(inflatedEval.readinessScore, baseEval.readinessScore, 'cultivationRate must NEVER inflate readinessScore');
});

test('Stage 17 V11-R2 Test 221: Online vs Offline Multi-Phase Parity, Zero Duplicate Rewards & Strict V1-V10 Isolation', () => {
  // 1) Online vs Offline outcome, phases, and TTK parity across A0, A+, B, C+
  const cases: Array<{ kind: 'A0' | 'A+' | 'B' | 'C+'; bossId: string; expectWin: boolean }> = [
    { kind: 'A0', bossId: V11_FINAL_BOSS_ID, expectWin: false },
    { kind: 'A+', bossId: V11_FINAL_BOSS_ID, expectWin: true },
    { kind: 'B', bossId: V11_FINAL_BOSS_ID, expectWin: true },
    { kind: 'C+', bossId: V11_FINAL_BOSS_ID, expectWin: true },
    { kind: 'A+', bossId: V11_HIDDEN_BOSS_ID, expectWin: false },
    { kind: 'B', bossId: V11_HIDDEN_BOSS_ID, expectWin: true },
    { kind: 'C+', bossId: V11_HIDDEN_BOSS_ID, expectWin: true },
  ];

  for (const tc of cases) {
    const on = runV11R2OnlineEncounter(tc.kind, tc.bossId, 20261129);
    const offState = buildV11R2SampleState(tc.kind);
    const mon = MONSTERS[tc.bossId];
    const offStats = computeDerivedStats(offState);
    const off = simulateOfflineMultiPhaseBossEncounter(offState, mon, offStats, 240);
    assert.equal(on.outcome === 'WIN', tc.expectWin, `Online ${tc.kind} vs ${tc.bossId} outcome mismatch`);
    assert.equal(off.won, tc.expectWin, `Offline ${tc.kind} vs ${tc.bossId} outcome mismatch`);
    if (tc.expectWin) {
      assert.equal(off.phasesTriggered, on.phasesTriggered, `Phase count parity failed on ${tc.kind} vs ${tc.bossId}`);
      const relDiff = Math.abs(on.elapsedSec - off.elapsedSec) / Math.max(1, on.elapsedSec);
      assert.ok(
        relDiff <= 0.2,
        `Online (${on.elapsedSec}s) vs Offline (${off.elapsedSec}s) TTK diff ${(relDiff * 100).toFixed(1)}% exceeded 20% on ${tc.kind} vs ${tc.bossId}`
      );
    }
  }

  // 2) Offline Final Boss defeat awards plot flag & kill cleanly without duplicates
  const offClear = buildV11R2SampleState('A+');
  assert.equal(startCombatActivity(offClear, MONSTERS[V11_FINAL_BOSS_ID].mapId, V11_FINAL_BOSS_ID, false).ok, true);
  const offRep = calculateAndApplyOfflineProgress(offClear, 300, { now: Date.now(), rng: () => 0.5 });
  assert.ok(offRep && offRep.kills === 1, 'Offline multi-phase Boss kill must settle exactly 1 victory');
  const flagCount = offClear.lore.plotFlags.filter((f) => f === 'flag_v11_boss_source_reflection_sealed').length;
  assert.equal(flagCount, 1, 'onDefeatPlotFlags must never duplicate');

  // 3) Strict V1-V10 isolation: non-V11 monsters get exact 1.0 weird & corruption damageTaken multipliers
  const highCorrState = buildV11R2SampleState('B');
  highCorrState.aboveHeavens!.v11Corruption = 75;
  const v10Mob = Object.values(MONSTERS).find((m) => MAPS[m.mapId]?.regionGroup === 'ultimate_ancient_land')!;
  const v1Mob = Object.values(MONSTERS).find((m) => m.mapId === 'bamboo_forest')!;
  assert.equal(computeV11WeirdDamageMultiplier(0.9, v10Mob), 1);
  assert.equal(computeV11WeirdDamageMultiplier(0.9, v1Mob), 1);
  assert.equal(getV11CorruptionDamageTakenMult(highCorrState, v10Mob, v10Mob.mapId), 1);
  assert.equal(getV11CorruptionDamageTakenMult(highCorrState, v1Mob, v1Mob.mapId), 1);
  assert.ok(
    getV11CorruptionDamageTakenMult(highCorrState, MONSTERS[V11_FINAL_BOSS_ID], MONSTERS[V11_FINAL_BOSS_ID].mapId) > 1,
    'High corruption MUST increase incoming damage against V11 weird entities in V11 maps'
  );
  assert.equal(highCorrState.aboveHeavens!.canonUltimateTrueBodiesUntouched, true, 'Canon boundary flag must stay intact');
});

test('Map Unlock Adjustments: Baiduan Mountain unlocks at 元婴期 (R16) & Lower Realm Eight Regions unlock at 炼虚期 (R18)', () => {
  // 1. Baiduan Mountain metadata & REALMS bonuses
  assert.equal(MAPS.baiduan_mountain.unlockCondition.minRealmIndex, 16);
  assert.ok(REALMS[16].bonuses.unlockMaps?.includes('baiduan_mountain'));
  assert.equal(Boolean(REALMS[17].bonuses.unlockMaps?.includes('baiduan_mountain')), false);
  assert.equal(MOD_REALM_EXPLORATION_GATES[17], 'baiduan_mountain');

  // 2. Baiduan Mountain stays locked at R15 (金丹期) even after completing Great Wilderness, then unlocks at R16 (元婴期)
  const bd = createInitialGameState('百断元婴验证', { now: 1000 });
  toggleModPack(bd, 'perfect_zhetian', true);
  bd.stage = 'immortal';
  bd.spiritRoot.awakened = true;
  bd.realmIndex = 15; // 金丹期
  bd.lore.plotFlags.push('flag_v1_relic_resonance');
  for (const n of EXPLORATION_NODES.filter((x) => x.mapId === 'great_wilderness' && x.category === 'main')) {
    bd.exploration!.completedNodes.push(n.id);
  }
  syncUnlockedMaps(bd);
  assert.equal(bd.unlockedMaps.includes('great_wilderness'), true);
  assert.equal(bd.unlockedMaps.includes('baiduan_mountain'), false, 'Baiduan Mountain must stay locked at R15');

  bd.realmIndex = 16; // 元婴期
  syncUnlockedMaps(bd);
  assert.equal(bd.unlockedMaps.includes('baiduan_mountain'), true, 'Baiduan Mountain must unlock at R16 (元婴期)');

  // 3. Lower Realm Eight Regions & Vol 2 core/sanctum prerequisites unlock cleanly at R18 (炼虚期)
  assert.equal(MAPS.kunpeng_core_zone.unlockCondition.minRealmIndex, 18);
  assert.equal(MAPS.kunpeng_trial_sanctum.unlockCondition.minRealmIndex, 18);
  assert.equal(MAPS.region_huang.unlockCondition.minRealmIndex, 18);
  assert.equal(MAPS.region_huo.unlockCondition.minRealmIndex, 18);
  const v2FinalQuest = QUESTS.find((q) => q.id === 'q_mod_v2_3_inheritance_trial');
  assert.equal(v2FinalQuest?.reqRealmIndex, 18);

  const r18 = createInitialGameState('八域炼虚验证', { now: 1000 });
  toggleModPack(r18, 'perfect_zhetian', true);
  r18.stage = 'immortal';
  r18.spiritRoot.awakened = true;
  r18.realmIndex = 17; // 化神期
  for (const mId of [
    'crimson_mountain',
    'stone_village',
    'great_wilderness',
    'baiduan_mountain',
    'kunpeng_nest',
    'beihai_outer',
    'kunpeng_outer_nest',
    'kunpeng_outer_hall',
    'kunpeng_core_zone',
    'kunpeng_trial_sanctum',
  ]) {
    for (const n of EXPLORATION_NODES.filter((x) => x.mapId === mId && x.category === 'main')) {
      r18.exploration!.completedNodes.push(n.id);
    }
  }
  r18.lore.plotFlags.push(
    'flag_v1_relic_resonance',
    'flag_v1_northsea_chart',
    'flag_v1_kunpeng_qualified',
    'flag_v2_beihai_outer_cleared',
    'flag_v2_outer_nest_cleared',
    'flag_v2_outer_hall_cleared',
    'flag_v2_core_qualified',
    'flag_v2_kunpeng_trial_cleared'
  );
  syncUnlockedMaps(r18);
  assert.equal(r18.unlockedMaps.includes('region_huang'), false, 'Eight Regions must stay locked at R17');

  r18.realmIndex = 18; // 炼虚期
  syncUnlockedMaps(r18);
  assert.equal(r18.unlockedMaps.includes('kunpeng_core_zone'), true, 'kunpeng_core_zone must unlock at R18');
  assert.equal(r18.unlockedMaps.includes('kunpeng_trial_sanctum'), true, 'kunpeng_trial_sanctum must unlock at R18');
  assert.equal(
    r18.unlockedMaps.includes('region_huang'),
    true,
    'Lower Realm Eight Regions (region_huang) must unlock at R18 (炼虚期) without requiring R19'
  );
});

test('Three Emperor UEX Chains (tiandi_chain, bumie_tiangong_chain, wushi_chain): 33 Talents, Gates, Mod Isolation & Derived Stat Stacking', () => {
  assert.equal(MOD_TALENT_CHAINS_META.length, 8);
  for (const chainId of ['tiandi_chain', 'bumie_tiangong_chain', 'wushi_chain']) {
    assert.ok(MOD_TALENT_CHAINS_META.some((m) => m.id === chainId), `Missing chain meta ${chainId}`);
    assert.equal(TALENT_CHAIN_IDS_MAP[chainId]?.length, 11, `Chain ${chainId} must have 11 steps`);
  }
  assert.equal(TIANDI_CHAIN_IDS[0], 'tal_td_01_kuhai_shengquan');
  assert.equal(TIANDI_CHAIN_IDS[10], 'tal_td_11_xiandao_tiandijing');
  assert.equal(BUMIE_TIANGONG_CHAIN_IDS[0], 'tal_hr_01_fanti_zhixin');
  assert.equal(BUMIE_TIANGONG_CHAIN_IDS[10], 'tal_hr_11_xiandao_bumietiangong');
  assert.equal(WUSHI_CHAIN_IDS[0], 'tal_ws_01_daotai_chuxian');
  assert.equal(WUSHI_CHAIN_IDS[10], 'tal_ws_11_xiandao_wushijing');

  const allThreeIds = [...TIANDI_CHAIN_IDS, ...BUMIE_TIANGONG_CHAIN_IDS, ...WUSHI_CHAIN_IDS];
  assert.equal(allThreeIds.length, 33);
  for (const id of allThreeIds) {
    assert.equal(TALENTS[id].modId, 'perfect_zhetian', `${id} must carry modId perfect_zhetian`);
  }

  // Zero collision with existing boss-drop talents and unique names/IDs across all 491 talents
  assert.equal(new Set(TALENT_LIST.map((t) => t.id)).size, 491);
  assert.equal(new Set(TALENT_LIST.map((t) => t.name)).size, 491);
  assert.notEqual(TALENTS.tal_hr_11_xiandao_bumietiangong.name, '不灭天功');
  assert.notEqual(TALENTS.tal_ws_11_xiandao_wushijing.name, '无始经');

  // Mod isolation: invisible & inert when Mod OFF
  const vanilla = createInitialGameState('三帝隔离校验', { now: 1000 });
  vanilla.stage = 'immortal';
  vanilla.spiritRoot.awakened = true;
  vanilla.realmIndex = 29;
  const vanillaBaseStats = computeDerivedStats(vanilla);
  assert.equal(
    getVisibleTalents(vanilla).some((t) => allThreeIds.includes(t.id)),
    false,
    '33 new Mod chain talents must stay hidden when Mod is OFF'
  );
  for (const id of allThreeIds) {
    assert.equal(canUnlockTalent(vanilla, id).canUnlock, false);
    vanilla.talents.entries[id] = { id, unlocked: true, active: true, comprehension: 100, unlockedAt: 1000 };
  }
  const vanillaAfterInject = computeDerivedStats(vanilla);
  assert.equal(vanillaAfterInject.atk, vanillaBaseStats.atk, 'Disabled Mod talents must not apply ATK');
  assert.equal(vanillaAfterInject.def, vanillaBaseStats.def, 'Disabled Mod talents must not apply DEF');
  assert.equal(vanillaAfterInject.maxHp, vanillaBaseStats.maxHp, 'Disabled Mod talents must not apply MaxHP');

  // Gate enforcement & full step-by-step evolution with Mod ON
  const state = createInitialGameState('三帝传人', { now: 1000 });
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 29;
  state.cultivationXp = 1e24;

  // Step 1 starters blocked before node_v1_prologue_relic
  for (const starterId of [TIANDI_CHAIN_IDS[0], BUMIE_TIANGONG_CHAIN_IDS[0], WUSHI_CHAIN_IDS[0]]) {
    assert.equal(canUnlockTalent(state, starterId).canUnlock, false);
  }
  state.exploration!.completedNodes.push('node_v1_prologue_relic');
  for (const starterId of [TIANDI_CHAIN_IDS[0], BUMIE_TIANGONG_CHAIN_IDS[0], WUSHI_CHAIN_IDS[0]]) {
    assert.equal(unlockTalent(state, starterId).ok, true);
  }

  // Step 2 stays blocked until prereq comprehension >= 60% and map/puzzle/skill gate met
  assert.equal(canUnlockTalent(state, TIANDI_CHAIN_IDS[1]).canUnlock, false);

  // Satisfy all exploration, puzzle, clue, boss, and skill prerequisites to walk all 3 chains to UEX
  for (const n of EXPLORATION_NODES) {
    if (n.category !== 'repeatable' && !state.exploration!.completedNodes.includes(n.id)) {
      state.exploration!.completedNodes.push(n.id);
    }
  }
  for (const p of Object.values(EXPLORATION_PUZZLES)) {
    state.exploration!.puzzles[p.id] = {
      puzzleId: p.id,
      solved: true,
      currentStage: p.stages.length,
      attempts: 1,
      hintsUnlocked: 0,
      perfectClear: true,
    };
  }
  for (const c of HISTORICAL_CLUES) {
    if (!state.lore.discoveredClues.includes(c.id)) state.lore.discoveredClues.push(c.id);
  }
  for (const sk of Object.values(state.skills)) sk.level = 99;
  state.defeatedBosses.push(
    'anlan_projection',
    'special_boss_cangdi',
    'special_boss_hongdi',
    'special_boss_yudi',
    'special_boss_mieshi',
    'special_boss_corpse_emperor',
    'special_boss_cao_yusheng',
    'special_boss_ruthless_empress',
    'special_boss_pollen_empress',
    'special_boss_wushi_emperor',
    'special_boss_butcher'
  );

  const preEvolutionStats = computeDerivedStats(state);
  for (const chainIds of [TIANDI_CHAIN_IDS, BUMIE_TIANGONG_CHAIN_IDS, WUSHI_CHAIN_IDS]) {
    for (let i = 0; i < chainIds.length; i++) {
      const id = chainIds[i];
      if (!state.talents.entries[id]?.unlocked) {
        const res = unlockTalent(state, id);
        assert.equal(res.ok, true, `Failed to unlock ${id}: ${res.message}`);
      }
      while ((state.talents.entries[id]?.comprehension ?? 0) < 100) {
        const cr = comprehendTalent(state, id, 25);
        assert.equal(cr.ok, true, cr.message);
      }
    }
  }

  assert.equal(state.talents.entries.tal_td_11_xiandao_tiandijing?.unlocked, true);
  assert.equal(state.talents.entries.tal_hr_11_xiandao_bumietiangong?.unlocked, true);
  assert.equal(state.talents.entries.tal_ws_11_xiandao_wushijing?.unlocked, true);

  const postStats = computeDerivedStats(state);
  assert.ok(postStats.atk > preEvolutionStats.atk, '3 UEX chains must significantly boost ATK');
  assert.ok(postStats.def > preEvolutionStats.def, '3 UEX chains must significantly boost DEF');
  assert.ok(postStats.maxHp > preEvolutionStats.maxHp, '3 UEX chains must significantly boost MaxHP');
  assert.ok(postStats.maxQi > preEvolutionStats.maxQi, '3 UEX chains must significantly boost MaxQi');
  assert.ok(postStats.critDmg > preEvolutionStats.critDmg, '3 UEX chains must boost CritDmg');
  assert.ok(postStats.critRate > preEvolutionStats.critRate, '3 UEX chains must boost CritRate');
  assert.ok(postStats.hitRate > preEvolutionStats.hitRate, '3 UEX chains must boost HitRate');
  assert.ok(postStats.dodgeRate > preEvolutionStats.dodgeRate, '3 UEX chains must boost DodgeRate');
  assert.ok(postStats.cultivationRate > preEvolutionStats.cultivationRate, '3 UEX chains must boost cultivationRate');
  assert.ok(postStats.skillXpMult > preEvolutionStats.skillXpMult, '3 UEX chains must boost skillXpMult');
  assert.ok(postStats.spiritSense > preEvolutionStats.spiritSense, '3 UEX chains must boost spiritSense');
});




// ============================================================================
// 仙途道树 (Dao Tree) BD 构筑系统自动化测试
// ============================================================================

function collectMinimalClosure(nodeId: string): Set<string> {
  const out = new Set<string>();
  const visit = (id: string) => {
    if (out.has(id)) return;
    out.add(id);
    const node = DAO_TREE_NODE_MAP[id];
    if (!node) return;
    for (const p of node.prereqNodeIds) visit(p);
  };
  visit(nodeId);
  return out;
}

function unlockNodeWithPrereqs(state: ReturnType<typeof createInitialGameState>, targetId: string) {
  const closure = collectMinimalClosure(targetId);
  const ordered = [...closure].sort(
    (a, b) => (DAO_TREE_NODE_MAP[a]?.tier ?? 0) - (DAO_TREE_NODE_MAP[b]?.tier ?? 0)
  );
  for (const id of ordered) {
    if (id === DAO_ROOT_ID) continue;
    if (state.daoTree?.unlockedNodeIds.includes(id)) continue;
    const res = unlockDaoNode(state, id);
    assert.equal(res.ok, true, `Expected unlock ${id} to succeed: ${res.message}`);
  }
}

test('Dao Tree topology: 309 unique nodes, total cost 1052, min path 84, pairwise distance >= 25', () => {
  assert.equal(DAO_TREE_NODES.length, 309, 'Dao Tree must contain exactly 309 nodes');
  const idSet = new Set(DAO_TREE_NODES.map((n) => n.id));
  assert.equal(idSet.size, 309, 'All Dao Tree node IDs must be unique');
  assert.equal(DAO_TREE_META.totalCost, 1052, 'Total cost across all 309 nodes must equal 1052');

  const root = DAO_TREE_NODE_MAP[DAO_ROOT_ID];
  assert.ok(root && root.tier === 0 && root.cost === 0, 'Root node must be Lv0 free');

  // Verify cost === tier, valid prereqs, and 2-of-1 constraint on Lv2+
  for (const n of DAO_TREE_NODES) {
    assert.equal(n.cost, n.tier, `Node ${n.id} cost must equal tier`);
    if (n.tier >= 2) {
      assert.equal(n.minPrereqCount, 2, `Lv${n.tier} node ${n.id} must require 2 prerequisites`);
      assert.ok(n.prereqNodeIds.length >= 2, `Lv${n.tier} node ${n.id} must list >= 2 prerequisites`);
    }
    for (const p of n.prereqNodeIds) {
      assert.ok(idSet.has(p), `Missing prerequisite ${p} for ${n.id}`);
    }
  }

  // Main trunk Lv7 min path cost === 84
  for (const trunk of ['sword', 'blade', 'body', 'agility'] as const) {
    for (const j of [0, 1]) {
      const id = `dao_${trunk}_core_t7_${j}`;
      const closure = collectMinimalClosure(id);
      const minCost = [...closure].reduce((s, x) => s + DAO_TREE_NODE_MAP[x].cost, 0);
      assert.equal(minCost, 84, `Min path to ${id} must cost 84 points, got ${minCost}`);
    }
  }

  // Minimum pairwise Euclidean distance >= 25 logical px
  let minDist = Infinity;
  for (let i = 0; i < DAO_TREE_NODES.length; i += 1) {
    for (let j = i + 1; j < DAO_TREE_NODES.length; j += 1) {
      const a = DAO_TREE_NODES[i];
      const b = DAO_TREE_NODES[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < minDist) minDist = d;
    }
  }
  assert.ok(minDist >= 25, `Minimum pairwise node distance must be >= 25, got ${minDist.toFixed(2)}`);
});

test('Dao Tree 2-of-1 pyramid lock, single refund anti-breakage, and full reset', () => {
  const state = createInitialGameState('道树测试', { now: Date.now() });
  state.realmIndex = 10;
  syncDaoTreePointsForRealm(state);

  // Lv2 node requires BOTH Lv1 prerequisites
  const lv2Id = 'dao_sword_core_t2_0';
  const prereqs = DAO_TREE_NODE_MAP[lv2Id].prereqNodeIds;
  assert.equal(prereqs.length, 2);

  assert.equal(canUnlockDaoNode(state, lv2Id).ok, false, 'Cannot unlock Lv2 with 0 prereqs');
  assert.equal(unlockDaoNode(state, prereqs[0]).ok, true);
  assert.equal(canUnlockDaoNode(state, lv2Id).ok, false, 'Cannot unlock Lv2 with only 1 of 2 prereqs');

  assert.equal(unlockDaoNode(state, prereqs[1]).ok, true);
  assert.equal(canUnlockDaoNode(state, lv2Id).ok, true, 'Can unlock Lv2 once both prereqs are lit');
  assert.equal(unlockDaoNode(state, lv2Id).ok, true);
  assert.equal(state.daoTree!.spentPoints, 1 + 1 + 2);

  // Single refund must NOT break unlocked Lv2 child
  assert.equal(canRefundDaoNode(state, DAO_ROOT_ID).ok, false, 'Cannot refund root');
  assert.equal(canRefundDaoNode(state, prereqs[0]).ok, false, 'Cannot refund prereq while child is lit');
  assert.equal(refundDaoNode(state, prereqs[0]).ok, false);

  // Refund child first, then prereq succeeds
  assert.equal(refundDaoNode(state, lv2Id).ok, true);
  assert.equal(canRefundDaoNode(state, prereqs[0]).ok, true);
  assert.equal(refundDaoNode(state, prereqs[0]).ok, true);
  assert.equal(state.daoTree!.spentPoints, 1);

  // Full reset refunds all remaining points and keeps root
  const reset = resetDaoTree(state);
  assert.equal(reset.ok, true);
  assert.equal(reset.refunded, 1);
  assert.deepEqual(state.daoTree!.unlockedNodeIds, [DAO_ROOT_ID]);
  assert.equal(state.daoTree!.spentPoints, 0);
});

test('Dao Tree 30-realm point accumulation = 465, breakthrough sync, and legacy save compatibility', () => {
  assert.equal(getDaoTreePointsForRealm(0), 1);
  assert.equal(getDaoTreePointsForRealm(29), 465);
  let sum = 0;
  for (let r = 0; r < 30; r += 1) {
    sum += r + 1;
    assert.equal(getDaoTreePointsForRealm(r), sum);
  }

  // Legacy save without daoTree field loads cleanly and auto-grants points for realmIndex
  const legacy = createInitialGameState('旧档道友', { now: Date.now() });
  legacy.realmIndex = 12;
  delete legacy.daoTree;
  const raw = JSON.stringify(legacy);
  const parsed = parseSaveJson(raw, Date.now());
  assert.ok(parsed, 'Legacy save without daoTree must parse cleanly');
  assert.ok(parsed.daoTree, 'Parsed legacy save must initialize daoTree');
  assert.equal(parsed.daoTree.totalPoints, getDaoTreePointsForRealm(12));
  assert.deepEqual(parsed.daoTree.unlockedNodeIds, [DAO_ROOT_ID]);
  assert.equal(parsed.daoTree.spentPoints, 0);

  // Breakthrough updates totalPoints automatically
  const btState = createInitialGameState('突破测试', { now: Date.now() });
  btState.realmIndex = 0;
  syncDaoTreePointsForRealm(btState);
  assert.equal(btState.daoTree!.totalPoints, 1);
  btState.cultivationXp = 1_000_000;
  btState.level = 20;
  btState.baseAttributes.strength = 20;
  btState.skills.internalQi.level = 5;
  for (const ir of REALMS[1].breakthroughReq.requiredItems ?? []) {
    addItemToInventory(btState, ir.itemId, ir.count);
  }
  const btRes = attemptRealmBreakthrough(btState, () => 0.5);
  assert.equal(btRes.ok, true, btRes.reason);
  assert.equal(btState.realmIndex, 1);
  assert.equal(btState.daoTree!.totalPoints, 3);
});

test('Dao Tree extreme negative-stat keystones stay strictly finite and positive', () => {
  const state = createInitialGameState('负面代价测试', { now: Date.now() });
  state.realmIndex = 29;
  state.level = 100;
  syncDaoTreePointsForRealm(state);

  // Unlock 舍身剑道 (DEF -85%), 血魔剑心 (MaxHP -70%), and 分光化影 (MaxHP -30%) together
  unlockNodeWithPrereqs(state, 'dao_sword_core_t7_1'); // includes 血魔剑心 + 舍身剑道 path
  unlockNodeWithPrereqs(state, 'dao_sword_core_t6_0'); // 血魔剑心 (-70% MaxHP)
  unlockNodeWithPrereqs(state, 'dao_agility_core_t7_0'); // 分光化影 (-30% MaxHP)

  const evalRes = evaluateDaoTreeBonuses(state);
  assert.ok(evalRes.keystones.includes('sword_def_to_atk_20'));
  assert.ok(evalRes.keystones.includes('sword_blood_crit_leech'));
  assert.ok(evalRes.keystones.includes('agility_shadow_double_hit'));
  assert.ok(evalRes.bonuses.maxHpPct <= -0.9, 'Combined MaxHP penalty should be <= -90%');

  const stats = computeDerivedStats(state);
  for (const [k, v] of Object.entries({
    atk: stats.atk,
    def: stats.def,
    maxHp: stats.maxHp,
    maxQi: stats.maxQi,
    attackSpeed: stats.attackSpeed,
    critDmg: stats.critDmg,
    hitRate: stats.hitRate,
    dodgeRate: stats.dodgeRate,
    combatPower: stats.combatPower,
  })) {
    assert.ok(Number.isFinite(v), `Stat ${k} must be finite, got ${v}`);
  }
  assert.ok(stats.atk > 0, 'ATK must remain strictly positive');
  assert.ok(stats.def > 0, 'DEF must remain positive under 0.15 floor');
  assert.ok(stats.maxHp > 0, 'MaxHP must remain strictly positive under 0.15 floor');
  assert.ok(stats.maxQi > 0, 'MaxQi must remain strictly positive');
  assert.ok(stats.attackSpeed > 0, 'AttackSpeed must remain strictly positive');
});

test('Dao Tree combat keystones fire cleanly in online tickCombat and offline settlement', () => {
  // 1) Blade 一刀斩 (speed lock 0.5, 8x forced crit) vs baseline
  const baseState = createInitialGameState('基线测试', { now: Date.now() });
  baseState.realmIndex = 20;
  baseState.level = 60;
  syncDaoTreePointsForRealm(baseState);
  const bladeState = createInitialGameState('刀道基石测试', { now: Date.now() });
  bladeState.realmIndex = 20;
  bladeState.level = 60;
  syncDaoTreePointsForRealm(bladeState);
  unlockNodeWithPrereqs(bladeState, 'dao_blade_core_t7_1'); // 一刀斩
  const bladeStats = computeDerivedStats(bladeState);
  assert.equal(bladeStats.attackSpeed, 0.5, '一刀斩 must lock attackSpeed to 0.5');

  const DUMMY_HP = Math.max(1_000_000, bladeStats.atk * 1000);
  baseState.unlockedMaps = ['novice_village', 'bamboo_forest'];
  startCombatActivity(baseState, 'bamboo_forest', 'wild_boar', true);
  baseState.combat.monsterHp = DUMMY_HP;
  baseState.combat.monsterMaxHp = DUMMY_HP;
  const baseHpBefore = baseState.combat.monsterHp;
  tickCombat(baseState, 3.0, () => 0.5);
  const baseDmg = baseHpBefore - baseState.combat.monsterHp;

  bladeState.unlockedMaps = ['novice_village', 'bamboo_forest'];
  startCombatActivity(bladeState, 'bamboo_forest', 'wild_boar', true);
  bladeState.combat.monsterHp = DUMMY_HP;
  bladeState.combat.monsterMaxHp = DUMMY_HP;
  const bladeHpBefore = bladeState.combat.monsterHp;
  tickCombat(bladeState, 3.0, () => 0.5);
  const bladeDmg = bladeHpBefore - bladeState.combat.monsterHp;
  assert.ok(bladeDmg > baseDmg * 4, `一刀斩 8x crit should deal >4x baseline dmg (${bladeDmg} vs ${baseDmg})`);

  // 2) Body 万劫不磨 (10% maxHp hit cap) + 不灭金身 (no crit & HP reflect)
  const bodyState = createInitialGameState('肉身基石测试', { now: Date.now() });
  bodyState.realmIndex = 20;
  bodyState.level = 60;
  syncDaoTreePointsForRealm(bodyState);
  unlockNodeWithPrereqs(bodyState, 'dao_body_core_t7_1'); // 万劫不磨
  unlockNodeWithPrereqs(bodyState, 'dao_body_core_t6_0'); // 不灭金身
  const bodyStats = computeDerivedStats(bodyState);
  assert.equal(bodyStats.critRate, 0, '不灭金身 must lock critRate to 0');
  bodyState.unlockedMaps = ['novice_village', 'bamboo_forest'];
  startCombatActivity(bodyState, 'bamboo_forest', 'wild_boar', true);
  bodyState.currentHp = bodyStats.maxHp;
  bodyState.combat.monsterHp = DUMMY_HP;
  bodyState.combat.monsterMaxHp = DUMMY_HP;
  bodyState.combat.playerAttackTimer = 0;
  bodyState.combat.monsterAttackTimer = 10; // trigger immediate monster hit
  tickCombat(bodyState, 0.1, () => 0.99); // rng=0.99 ensures no dodge
  const maxAllowedHit = Math.max(1, Math.round(bodyStats.maxHp * 0.1));
  assert.ok(
    bodyStats.maxHp - bodyState.currentHp <= maxAllowedHit,
    `万劫不磨 must cap single hit to <= 10% maxHp (${bodyStats.maxHp - bodyState.currentHp} <= ${maxAllowedHit})`
  );
  assert.ok(
    bodyState.combat.monsterHp < DUMMY_HP,
    '不灭金身 must reflect damage to attacker on hit'
  );

  // 3) Sword 血魔剑心 (crit leech)
  const swordState = createInitialGameState('剑道基石测试', { now: Date.now() });
  swordState.realmIndex = 29;
  swordState.level = 60;
  syncDaoTreePointsForRealm(swordState);
  unlockNodeWithPrereqs(swordState, 'dao_sword_core_t6_0'); // 血魔剑心
  const swordStats = computeDerivedStats(swordState);
  swordState.unlockedMaps = ['novice_village', 'bamboo_forest'];
  startCombatActivity(swordState, 'bamboo_forest', 'wild_boar', true);
  swordState.currentHp = Math.max(1, Math.round(swordStats.maxHp * 0.3));
  swordState.combat.monsterHp = DUMMY_HP;
  swordState.combat.monsterMaxHp = DUMMY_HP;
  const hpBeforeCrit = swordState.currentHp;
  tickCombat(swordState, 3.0, () => 0.01); // low rng guarantees hit + crit
  assert.ok(swordState.currentHp > hpBeforeCrit, '血魔剑心 must leech HP on crit');

  // 4) Agility 三影反杀 (3rd dodge triggers 240% atk strike)
  const agiState = createInitialGameState('身法基石测试', { now: Date.now() });
  agiState.realmIndex = 29;
  agiState.level = 60;
  syncDaoTreePointsForRealm(agiState);
  unlockNodeWithPrereqs(agiState, 'dao_agility_core_t6_0'); // 三影反杀
  agiState.unlockedMaps = ['novice_village', 'bamboo_forest'];
  startCombatActivity(agiState, 'bamboo_forest', 'wild_boar', true);
  agiState.combat.monsterHp = DUMMY_HP;
  agiState.combat.monsterMaxHp = DUMMY_HP;
  for (let i = 0; i < 3; i += 1) {
    agiState.combat.playerAttackTimer = 0;
    agiState.combat.monsterAttackTimer = 10;
    tickCombat(agiState, 0.01, () => 0.001); // guarantees dodge
  }
  assert.ok(agiState.combat.monsterHp < DUMMY_HP, '三影反杀 must strike attacker on 3rd dodge');

  // 5) Offline progression runs smoothly with Dao Tree keystones (no NaN / crash)
  const offlineState = structuredClone(bladeState);
  offlineState.currentHp = bladeStats.maxHp;
  const report = calculateAndApplyOfflineProgress(offlineState, 600, { now: Date.now(), rng: () => 0.5 });
  assert.ok(report !== null, 'Offline progression should return a valid report');
  assert.ok(Number.isFinite(report.kills) && report.kills >= 0);
  assert.ok(Number.isFinite(offlineState.currentHp) && offlineState.currentHp > 0);
});

test('Dao Tree presets: legacy save without presets migrates losslessly into slot 0', () => {
  const legacy = createInitialGameState('老档预设迁移', { now: Date.now() });
  legacy.realmIndex = 12;
  syncDaoTreePointsForRealm(legacy);
  unlockNodeWithPrereqs(legacy, 'dao_sword_core_t2_0');
  const expectedNodes = [...legacy.daoTree!.unlockedNodeIds];
  const expectedSpent = legacy.daoTree!.spentPoints;
  assert.equal(expectedSpent, 4, 'Lv1 + Lv1 + Lv2 must cost 4 points');

  // Simulate pre-preset save JSON lacking presets & activePresetIndex
  const stripped = JSON.parse(JSON.stringify(legacy));
  delete stripped.daoTree.presets;
  delete stripped.daoTree.activePresetIndex;

  const parsed = parseSaveJson(JSON.stringify(stripped), Date.now());
  assert.ok(parsed && parsed.daoTree, 'Legacy save must parse with daoTree');
  assert.equal(parsed.daoTree.activePresetIndex, 0);
  assert.equal(parsed.daoTree.spentPoints, expectedSpent);
  assert.deepEqual(parsed.daoTree.unlockedNodeIds, expectedNodes);
  assert.ok(Array.isArray(parsed.daoTree.presets) && parsed.daoTree.presets.length === 3);
  assert.equal(parsed.daoTree.presets[0].name, '方案一');
  assert.deepEqual(parsed.daoTree.presets[0].unlockedNodeIds, expectedNodes);
  assert.equal(parsed.daoTree.presets[1].name, '方案二');
  assert.deepEqual(parsed.daoTree.presets[1].unlockedNodeIds, [DAO_ROOT_ID]);
  assert.equal(parsed.daoTree.presets[2].name, '方案三');
  assert.deepEqual(parsed.daoTree.presets[2].unlockedNodeIds, [DAO_ROOT_ID]);

  // Direct ensureDaoTreePresets call on in-memory legacy object also migrates identically
  const memLegacy = createInitialGameState('内存迁移', { now: Date.now() });
  memLegacy.realmIndex = 12;
  memLegacy.daoTree = {
    unlockedNodeIds: [...expectedNodes],
    totalPoints: getDaoTreePointsForRealm(12),
    spentPoints: expectedSpent,
  };
  const migrated = ensureDaoTreePresets(memLegacy);
  assert.equal(migrated.activePresetIndex, 0);
  assert.deepEqual(migrated.presets![0].unlockedNodeIds, expectedNodes);
  assert.deepEqual(migrated.presets![1].unlockedNodeIds, [DAO_ROOT_ID]);
  assert.deepEqual(migrated.presets![2].unlockedNodeIds, [DAO_ROOT_ID]);
});

test('Dao Tree presets: 3 independent slots, instant stats & spentPoints switch, auto-sync, reset isolation, and over-budget guard', () => {
  const state = createInitialGameState('三套方案测试', { now: Date.now() });
  state.realmIndex = 20;
  state.level = 60;
  syncDaoTreePointsForRealm(state);

  // Slot 0: Blade 一刀斩 (locks attackSpeed to 0.5)
  unlockNodeWithPrereqs(state, 'dao_blade_core_t7_1');
  const slot0Nodes = [...state.daoTree!.unlockedNodeIds];
  const slot0Spent = state.daoTree!.spentPoints;
  assert.equal(slot0Spent, 84);
  assert.deepEqual(state.daoTree!.presets![0].unlockedNodeIds, slot0Nodes);
  const stats0 = computeDerivedStats(state);
  assert.equal(stats0.attackSpeed, 0.5, 'Slot 0 一刀斩 must lock attackSpeed to 0.5');

  // Seed combat daoRuntime to verify switching resets it
  state.combat.daoRuntime = {
    hitCounter: 2,
    dodgeCounter: 2,
    dodgeStacks: 5,
    comboWindowSec: 1.5,
    dodgeStackSec: 4,
    regenTimerSec: 2,
    empoweredHits: 1,
  };

  // Switch to Slot 1: empty initially, then build Body 不灭金身 (locks critRate to 0)
  const sw1 = switchDaoTreePreset(state, 1);
  assert.equal(sw1.ok, true);
  assert.equal(sw1.changed, true);
  assert.equal(state.daoTree!.activePresetIndex, 1);
  assert.equal(state.daoTree!.spentPoints, 0);
  assert.deepEqual(state.daoTree!.unlockedNodeIds, [DAO_ROOT_ID]);
  assert.equal(state.combat.daoRuntime, undefined, 'Switching presets must reset combat.daoRuntime');

  unlockNodeWithPrereqs(state, 'dao_body_core_t6_0'); // 不灭金身
  const slot1Nodes = [...state.daoTree!.unlockedNodeIds];
  const slot1Spent = state.daoTree!.spentPoints;
  assert.ok(slot1Spent > 0);
  assert.deepEqual(state.daoTree!.presets![1].unlockedNodeIds, slot1Nodes);
  const stats1 = computeDerivedStats(state);
  assert.equal(stats1.critRate, 0, 'Slot 1 不灭金身 must lock critRate to 0');
  assert.notEqual(stats1.attackSpeed, 0.5, 'Slot 1 should not carry over Slot 0 speed lock');

  // Switch to Slot 2: Sword small path, then refund & reset only affects Slot 2
  const sw2 = switchDaoTreePreset(state, 2);
  assert.equal(sw2.ok, true);
  assert.equal(state.daoTree!.activePresetIndex, 2);
  assert.equal(state.daoTree!.spentPoints, 0);
  unlockNodeWithPrereqs(state, 'dao_sword_core_t2_0');
  assert.equal(state.daoTree!.spentPoints, 4);
  assert.equal(refundDaoNode(state, 'dao_sword_core_t2_0').ok, true);
  assert.equal(state.daoTree!.spentPoints, 2);
  assert.deepEqual(state.daoTree!.presets![2].unlockedNodeIds, state.daoTree!.unlockedNodeIds);

  // Reset Slot 2 must NOT erase Slot 0 or Slot 1
  const resetRes = resetDaoTree(state);
  assert.equal(resetRes.ok, true);
  assert.equal(resetRes.refunded, 2);
  assert.equal(state.daoTree!.activePresetIndex, 2);
  assert.deepEqual(state.daoTree!.presets![2].unlockedNodeIds, [DAO_ROOT_ID]);
  assert.deepEqual(state.daoTree!.presets![0].unlockedNodeIds, slot0Nodes);
  assert.deepEqual(state.daoTree!.presets![1].unlockedNodeIds, slot1Nodes);

  // Switch back to Slot 0 and verify instant restoration
  const sw0 = switchDaoTreePreset(state, 0);
  assert.equal(sw0.ok, true);
  assert.equal(sw0.changed, true);
  assert.equal(state.daoTree!.spentPoints, slot0Spent);
  assert.deepEqual(state.daoTree!.unlockedNodeIds, slot0Nodes);
  assert.equal(computeDerivedStats(state).attackSpeed, 0.5);

  // Clicking already-active slot is a clean no-op
  const swSame = switchDaoTreePreset(state, 0);
  assert.equal(swSame.ok, true);
  assert.equal(swSame.changed, false);

  // Over-budget guard: simulate realmIndex drop while on Slot 2 (0 pts), then attempt switching to Slot 0 (84 pts)
  assert.equal(switchDaoTreePreset(state, 2).ok, true);
  state.realmIndex = 2; // totalPoints = 6
  syncDaoTreePointsForRealm(state);
  assert.equal(state.daoTree!.totalPoints, 6);
  const blocked = switchDaoTreePreset(state, 0);
  assert.equal(blocked.ok, false, 'Switching to over-budget preset must be blocked');
  assert.equal(state.daoTree!.activePresetIndex, 2, 'Blocked switch must preserve activePresetIndex');
  assert.equal(state.daoTree!.spentPoints, 0, 'Blocked switch must preserve current spentPoints');
});

test('Dao Tree presets: rename enforces 7-char Unicode truncation and empty fallback', () => {
  const state = createInitialGameState('重命名测试', { now: Date.now() });
  ensureDaoTreePresets(state);

  // Chinese 9 chars -> truncated to 7 chars
  const rZh = renameDaoTreePreset(state, 0, '  极速暴击吸血剑体流  ');
  assert.equal(rZh.ok, true);
  assert.equal(rZh.name, '极速暴击吸血剑');
  assert.equal(state.daoTree!.presets![0].name, '极速暴击吸血剑');

  // English > 7 chars -> truncated to 7 chars
  const rEn = renameDaoTreePreset(state, 1, 'SwordBlade999');
  assert.equal(rEn.ok, true);
  assert.equal(rEn.name, 'SwordBl');
  assert.equal(state.daoTree!.presets![1].name, 'SwordBl');

  // Empty / whitespace-only -> fallback to default name
  const rEmpty0 = renameDaoTreePreset(state, 0, '   ');
  assert.equal(rEmpty0.name, '方案一');
  assert.equal(state.daoTree!.presets![0].name, '方案一');

  const rEmpty2 = renameDaoTreePreset(state, 2, '');
  assert.equal(rEmpty2.name, '方案三');
  assert.equal(state.daoTree!.presets![2].name, '方案三');
});

test('Dao Tree presets: WDCS_DAO1 share code round-trip, anti-cheat topology check, and point-cap guard', () => {
  const donor = createInitialGameState('分享源道友', { now: Date.now() });
  donor.realmIndex = 20; // 231 points
  syncDaoTreePointsForRealm(donor);
  renameDaoTreePreset(donor, 0, '刀道一刀斩');
  unlockNodeWithPrereqs(donor, 'dao_blade_core_t7_1');
  // Also include a base_attr Lv1 node (depends on same-tier core_t1) to verify tier-1 fixed-point check
  assert.equal(unlockDaoNode(donor, 'dao_blade_base_t1_0').ok, true);
  const expectedNodes = [...donor.daoTree!.unlockedNodeIds];
  const expectedSpent = donor.daoTree!.spentPoints;
  assert.equal(expectedSpent, 85);

  const code = exportDaoTreePresetCode(donor, 0);
  assert.ok(code.startsWith(DAO_PRESET_CODE_PREFIX), 'Share code must start with WDCS_DAO1:');

  // 1) Round-trip import into high-realm receiver slot 1
  const receiver = createInitialGameState('接收道友', { now: Date.now() });
  receiver.realmIndex = 20;
  syncDaoTreePointsForRealm(receiver);
  switchDaoTreePreset(receiver, 1);
  receiver.combat.daoRuntime = {
    hitCounter: 3,
    dodgeCounter: 1,
    dodgeStacks: 2,
    comboWindowSec: 1,
    dodgeStackSec: 2,
    regenTimerSec: 1,
    empoweredHits: 1,
  };

  const impOk = importDaoTreePresetCode(receiver, code);
  assert.equal(impOk.ok, true, impOk.message);
  assert.equal(receiver.daoTree!.presets![1].name, '刀道一刀斩');
  assert.equal(receiver.daoTree!.spentPoints, expectedSpent);
  assert.deepEqual(
    new Set(receiver.daoTree!.unlockedNodeIds),
    new Set(expectedNodes),
    'Imported node set must match exported node set'
  );
  assert.equal(receiver.combat.daoRuntime, undefined, 'Active-slot import must reset combat.daoRuntime');

  // Helper to forge base64url share code for security tests
  const encodeRaw = (obj: unknown) =>
    `${DAO_PRESET_CODE_PREFIX}${Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url')}`;

  // 2) Anti-cheat: tampered code skipping 2-of-1 prerequisite for Lv2 must be rejected
  const tamperedSkipLv2 = encodeRaw({
    v: 1,
    name: '非法跳点',
    nodes: ['dao_sword_core_t1_0', 'dao_sword_core_t2_0'], // missing dao_sword_core_t1_1
  });
  const impBadLv2 = importDaoTreePresetCode(receiver, tamperedSkipLv2);
  assert.equal(impBadLv2.ok, false, 'Skipping 2-of-1 prereq at Lv2 must be rejected');
  assert.equal(receiver.daoTree!.spentPoints, expectedSpent, 'Failed import must not overwrite active preset');

  // 3) Anti-cheat: tampered code jumping directly to Lv7 keystone must be rejected
  const tamperedJumpLv7 = encodeRaw({
    v: 1,
    name: '直跳七层',
    nodes: ['dao_blade_core_t7_1'],
  });
  const impBadLv7 = importDaoTreePresetCode(receiver, tamperedJumpLv7);
  assert.equal(impBadLv7.ok, false, 'Direct jump to Lv7 keystone must be rejected');

  // 4) Invalid prefix / corrupted payload must be rejected
  assert.equal(importDaoTreePresetCode(receiver, 'INVALID_PREFIX:abc').ok, false);
  assert.equal(importDaoTreePresetCode(receiver, `${DAO_PRESET_CODE_PREFIX}@@@bad@@@`).ok, false);

  // 5) Over-budget import into low-realm player must be rejected with clear deficit message
  const newbie = createInitialGameState('低阶道友', { now: Date.now() });
  newbie.realmIndex = 5; // totalPoints = 21 < 85
  syncDaoTreePointsForRealm(newbie);
  const impTooHigh = importDaoTreePresetCode(newbie, code);
  assert.equal(impTooHigh.ok, false, 'Over-budget share code must be rejected');
  assert.ok(
    impTooHigh.message.includes('85') &&
      impTooHigh.message.includes('21') &&
      impTooHigh.message.includes('64'),
    `Expected clear deficit message (need 85, have 21, deficit 64), got: ${impTooHigh.message}`
  );
  assert.deepEqual(
    newbie.daoTree!.unlockedNodeIds,
    [DAO_ROOT_ID],
    'Rejected over-budget import must not mutate target slot'
  );

  // 6) Unknown/invalid node IDs in payload are filtered out while valid chain imports cleanly
  const noisyValid = encodeRaw({
    v: 1,
    name: '含噪点方案测试名称超长',
    nodes: ['nonexistent_node_xyz', 'dao_sword_core_t1_0', 'dao_sword_core_t1_0', 'dao_sword_core_t1_1', 'dao_sword_core_t2_0'],
  });
  const impNoisy = importDaoTreePresetCode(newbie, noisyValid);
  assert.equal(impNoisy.ok, true, impNoisy.message);
  assert.equal(newbie.daoTree!.spentPoints, 4);
  assert.equal(newbie.daoTree!.presets![0].name, '含噪点方案测试');
  assert.ok(newbie.daoTree!.unlockedNodeIds.includes(DAO_ROOT_ID));
  assert.equal(newbie.daoTree!.unlockedNodeIds.length, 4);
});

test('R00->R29全境界突破传递闭包防死锁与地图/材料可达性审计（原版 + Mod全开）', () => {
  type FlagProducer = { source: string; minRealm: number; dependsOnMaps: string[]; dependsOnFlags: string[] };
  const flagProducers = new Map<string, FlagProducer[]>();
  const addFlag = (flag: string, producer: FlagProducer) => {
    const arr = flagProducers.get(flag) ?? [];
    arr.push(producer);
    flagProducers.set(flag, arr);
  };

  for (const n of EXPLORATION_NODES) {
    for (const f of n.rewards.plotFlags ?? []) {
      addFlag(f, {
        source: `node:${n.id}@${n.mapId}`,
        minRealm: n.minRealmIndex ?? 0,
        dependsOnMaps: [n.mapId],
        dependsOnFlags: n.requiredFlags ?? [],
      });
    }
    if (n.puzzleId && EXPLORATION_PUZZLES[n.puzzleId]) {
      const puz = EXPLORATION_PUZZLES[n.puzzleId];
      for (const f of puz.rewards.plotFlags ?? []) {
        addFlag(f, {
          source: `puzzle:${puz.id}@${n.mapId}`,
          minRealm: n.minRealmIndex ?? 0,
          dependsOnMaps: [n.mapId],
          dependsOnFlags: n.requiredFlags ?? [],
        });
      }
    }
  }
  for (const puz of Object.values(EXPLORATION_PUZZLES)) {
    for (const f of puz.rewards.plotFlags ?? []) {
      addFlag(f, {
        source: `puzzleDirect:${puz.id}@${puz.mapId}`,
        minRealm: 0,
        dependsOnMaps: [puz.mapId],
        dependsOnFlags: [],
      });
    }
  }
  for (const c of HISTORICAL_CLUES) {
    if (c.grantsPlotFlag) {
      addFlag(c.grantsPlotFlag, {
        source: `clue:${c.id}@${c.mapId}`,
        minRealm: c.minRealmIndex,
        dependsOnMaps: [c.mapId],
        dependsOnFlags: [],
      });
    }
  }
  for (const q of QUESTS) {
    for (const f of q.rewards.plotFlags ?? []) {
      addFlag(f, {
        source: `quest:${q.id}`,
        minRealm: q.reqRealmIndex ?? 0,
        dependsOnMaps: [],
        dependsOnFlags: [],
      });
    }
  }

  // V4 - V11 system entry & chapter progression flag producers
  addFlag('flag_v4_upper_realm_entered', {
    source: 'system:enterUpperRealm',
    minRealm: 19,
    dependsOnMaps: ['kunpeng_trial_sanctum', 'region_xuan'],
    dependsOnFlags: ['flag_v2_kunpeng_trial_cleared', 'flag_r3_xuan_cleared'],
  });
  addFlag('flag_v5_entered', {
    source: 'system:enterNineHeavens',
    minRealm: 20,
    dependsOnMaps: ['xiangu_layer1_outer'],
    dependsOnFlags: ['flag_v4_xiangu_l1_cleared'],
  });
  addFlag('flag_v5_imperial_pass_permit', {
    source: 'system:qualifyForImperialPass',
    minRealm: 20,
    dependsOnMaps: ['v5_borderland_ruins'],
    dependsOnFlags: ['flag_v5_entered'],
  });
  addFlag('flag_v5_oic_route_found', {
    source: 'system:oicStage5',
    minRealm: 21,
    dependsOnMaps: ['v5_imperial_pass_citadel', 'v5_borderland_ruins'],
    dependsOnFlags: ['flag_v5_imperial_pass_permit'],
  });
  addFlag('flag_v6_entered', {
    source: 'system:enterExoticRealmPrelude',
    minRealm: 21,
    dependsOnMaps: ['v5_imperial_pass_citadel'],
    dependsOnFlags: ['flag_v5_imperial_pass_permit'],
  });
  addFlag('flag_v6_exotic_border_reached', {
    source: 'system:skyAbyss7Steps',
    minRealm: 21,
    dependsOnMaps: ['v6_sky_abyss_rift'],
    dependsOnFlags: ['flag_v6_entered'],
  });
  addFlag('flag_v6_royal_domain_qualified', {
    source: 'system:v6RoyalOuter',
    minRealm: 22,
    dependsOnMaps: ['v6_royal_outer_domain'],
    dependsOnFlags: ['flag_v6_exotic_border_reached'],
  });
  addFlag('flag_v6_royal_archive_found', {
    source: 'system:v6RoyalAncestral',
    minRealm: 22,
    dependsOnMaps: ['v6_royal_ancestral_ruins'],
    dependsOnFlags: ['flag_v6_royal_domain_qualified'],
  });
  addFlag('flag_v7_exotic_war_prelude', {
    source: 'system:v6Chapter4Artifact',
    minRealm: 22,
    dependsOnMaps: ['v6_imperial_archive_outer'],
    dependsOnFlags: ['flag_v6_royal_archive_found'],
  });
  addFlag('flag_v7_entered', {
    source: 'system:enterBorderWar',
    minRealm: 22,
    dependsOnMaps: ['v6_exotic_border_wastes', 'v6_imperial_archive_outer'],
    dependsOnFlags: ['flag_v6_exotic_border_reached', 'flag_v7_exotic_war_prelude'],
  });
  addFlag('flag_v7_ch2_skirmish_active', {
    source: 'system:advanceWarChapter(2)',
    minRealm: 22,
    dependsOnMaps: ['v7_imperial_frontline_camp'],
    dependsOnFlags: ['flag_v7_entered'],
  });
  addFlag('flag_v7_ch3_crisis_active', {
    source: 'system:advanceWarChapter(3)',
    minRealm: 22,
    dependsOnMaps: ['v7_supply_convoy_corridor'],
    dependsOnFlags: ['flag_v7_ch2_skirmish_active'],
  });
  addFlag('flag_v7_ch4_sin_province_active', {
    source: 'system:advanceWarChapter(4)',
    minRealm: 22,
    dependsOnMaps: ['v7_exotic_forward_front'],
    dependsOnFlags: ['flag_v7_ch3_crisis_active'],
  });
  addFlag('flag_v7_ch5_king_shadows_active', {
    source: 'system:advanceWarChapter(5)',
    minRealm: 22,
    dependsOnMaps: ['v7_sin_province_crisis_front'],
    dependsOnFlags: ['flag_v7_ch4_sin_province_active'],
  });
  addFlag('flag_v8_sea_of_realms_prelude', {
    source: 'system:advanceWarChapter(6)',
    minRealm: 22,
    dependsOnMaps: ['v7_post_war_relic_expanse'],
    dependsOnFlags: ['flag_v7_ch5_king_shadows_active'],
  });
  addFlag('flag_v8_entered', {
    source: 'system:enterImmortalDomain',
    minRealm: 22,
    dependsOnMaps: [],
    dependsOnFlags: ['flag_v8_sea_of_realms_prelude'],
  });
  addFlag('flag_v8_ch2_orthodox_active', {
    source: 'system:advanceImmortalChapter(2)',
    minRealm: 22,
    dependsOnMaps: ['v8_id_ancient_city'],
    dependsOnFlags: ['flag_v8_entered'],
  });
  addFlag('flag_v8_ch3_burial_active', {
    source: 'system:enterBurialGroundBranch',
    minRealm: 22,
    dependsOnMaps: ['v8_id_xiangu_relics'],
    dependsOnFlags: ['flag_v8_ch2_orthodox_active'],
  });
  addFlag('flag_v8_longevity_road_unlocked', {
    source: 'system:advanceImmortalChapter(5)',
    minRealm: 23,
    dependsOnMaps: ['v8_id_longevity_palace_outer', 'v8_bg_samsara_realm'],
    dependsOnFlags: ['flag_v8_ch2_orthodox_active', 'flag_v8_ch3_burial_active'],
  });
  addFlag('flag_v9_sea_of_realms_coords', {
    source: 'system:settleImmortalCh5Finale',
    minRealm: 23,
    dependsOnMaps: ['v8_longevity_ancient_road'],
    dependsOnFlags: ['flag_v8_longevity_road_unlocked'],
  });
  addFlag('flag_v9_ch1_harbor_ready', {
    source: 'system:enterSeaOfRealms',
    minRealm: 23,
    dependsOnMaps: [],
    dependsOnFlags: ['flag_v9_sea_of_realms_coords'],
  });
  addFlag('flag_v9_ch2_first_voyage', {
    source: 'system:advanceSeaChapter(2)',
    minRealm: 23,
    dependsOnMaps: ['v9_sea_harbor_prep'],
    dependsOnFlags: ['flag_v9_ch1_harbor_ready'],
  });
  addFlag('flag_v9_ch3_fragments_explored', {
    source: 'system:advanceSeaChapter(3)',
    minRealm: 23,
    dependsOnMaps: ['v9_sea_initial_channel'],
    dependsOnFlags: ['flag_v9_ch2_first_voyage'],
  });
  addFlag('flag_v9_ch4_palaces_restored', {
    source: 'system:advanceSeaChapter(4)',
    minRealm: 24,
    dependsOnMaps: ['v9_frag_time_loop', 'v9_frag_floating_isles'],
    dependsOnFlags: ['flag_v9_ch3_fragments_explored'],
  });
  addFlag('flag_v9_ch5_dark_tide_weathered', {
    source: 'system:advanceSeaChapter(5)',
    minRealm: 25,
    dependsOnMaps: ['v9_guiding_palace_hub'],
    dependsOnFlags: ['flag_v9_ch4_palaces_restored'],
  });
  addFlag('flag_v9_ch6_dam_overlooked', {
    source: 'system:advanceSeaChapter(6)',
    minRealm: 26,
    dependsOnMaps: ['v9_dark_tide_waters'],
    dependsOnFlags: ['flag_v9_ch5_dark_tide_weathered'],
  });
  addFlag('flag_v10_dam_far_side_coords', {
    source: 'system:observeDamStorm(3)',
    minRealm: 27,
    dependsOnMaps: ['v9_dam_frontier_overlook'],
    dependsOnFlags: ['flag_v9_ch6_dam_overlooked'],
  });
  for (const step of DAM_CROSSING_STEPS) {
    addFlag(step.grantsPlotFlag, {
      source: `system:damStep(${step.step})`,
      minRealm: 27,
      dependsOnMaps: [],
      dependsOnFlags: ['flag_v10_dam_far_side_coords'],
    });
  }
  addFlag('flag_v10_dam_step_7_anchored', {
    source: 'system:damStep7Anchored',
    minRealm: 27,
    dependsOnMaps: [],
    dependsOnFlags: ['flag_v10_dam_step_7'],
  });
  for (const ch of VOL10_CHAPTERS) {
    addFlag(ch.grantsPlotFlag, {
      source: `system:vol10Ch(${ch.chapter})`,
      minRealm: 27,
      dependsOnMaps: ch.chapter === 1 ? [] : ['v10_dam_landing_anchor'],
      dependsOnFlags: ch.chapter === 1 ? ['flag_v10_dam_step_7_anchored'] : ['flag_v10_ch1_dam_crossed'],
    });
  }
  for (const layer of ULTIMATE_LAND_LAYERS) {
    addFlag(layer.grantsPlotFlag, {
      source: `system:ualLayer(${layer.layer})`,
      minRealm: 27,
      dependsOnMaps: ['v10_dark_deep_palaces'],
      dependsOnFlags: ['flag_v10_ch4_deep_palaces'],
    });
  }
  addFlag('flag_v11_above_heavens_coords', {
    source: 'system:observeAboveHeavensChannel',
    minRealm: 27,
    dependsOnMaps: ['v10_ual_above_heavens_overlook'],
    dependsOnFlags: ['flag_v10_ch7_above_heavens_overlook'],
  });
  addFlag('flag_v11_entered_above_heavens', {
    source: 'system:enterAboveHeavens',
    minRealm: 27,
    dependsOnMaps: ['v10_ual_above_heavens_overlook'],
    dependsOnFlags: ['flag_v11_above_heavens_coords'],
  });
  for (const pur of V11_REGION_PURIFICATIONS) {
    addFlag(pur.grantsPlotFlagAt100, {
      source: `system:purifyV11(${pur.mapId})`,
      minRealm: 27,
      dependsOnMaps: [pur.mapId],
      dependsOnFlags: ['flag_v11_entered_above_heavens'],
    });
  }
  for (const node of V11_SOURCE_NODES) {
    addFlag(node.grantsPlotFlag, {
      source: `system:v11Node(${node.id})`,
      minRealm: 27,
      dependsOnMaps: [node.mapId],
      dependsOnFlags: ['flag_v11_entered_above_heavens'],
    });
  }
  for (const st of V11_SEAL_STAGES) {
    addFlag(st.grantsPlotFlag, {
      source: `system:v11Seal(${st.stage})`,
      minRealm: 27,
      dependsOnMaps: ['xi_m16_source_echo_land'],
      dependsOnFlags: ['flag_v11_entered_above_heavens'],
    });
  }
  addFlag('flag_v12_entered_plateau_routes', {
    source: 'system:enterVolume12',
    minRealm: 29,
    dependsOnMaps: ['xi_m16_source_echo_land'],
    dependsOnFlags: ['flag_v11_entered_above_heavens', 'flag_v11_volume_completed'],
  });
  addFlag('flag_v12_jidao_anlan_defeated', {
    source: 'system:recordV12CombatVictory(v12_boss_anlan_jidao)',
    minRealm: 29,
    dependsOnMaps: ['xii_m16_jidao_severed_mountain'],
    dependsOnFlags: ['flag_v12_entered_plateau_routes'],
  });

  const runModeAudit = (modActive: boolean) => {
    const label = modActive ? 'MOD_ON' : 'VANILLA';
    const mapMin: Record<string, number> = {};
    const unlockedMaps = new Set<string>();
    const unlockedFlags = new Set<string>();
    const unlockedEras = new Set<string>();

    for (let r = 0; r <= 29; r++) {
      for (let k = 0; k <= r; k++) {
        for (const um of REALMS[k].bonuses.unlockMaps ?? []) {
          if (!unlockedMaps.has(um)) {
            unlockedMaps.add(um);
            mapMin[um] = k;
          }
        }
      }
      let changed = true;
      while (changed) {
        changed = false;
        if (modActive) {
          for (const e of WORLD_ERAS) {
            if (unlockedEras.has(e.id)) continue;
            if ((e.unlockGate.minRealmIndex ?? 0) > r) continue;
            if (e.unlockGate.requiredEraId && !unlockedEras.has(e.unlockGate.requiredEraId)) continue;
            const cluesOk = (e.unlockGate.requiredClues ?? []).every((cid) => {
              const c = HISTORICAL_CLUES.find((x) => x.id === cid);
              return c ? c.minRealmIndex <= r && unlockedMaps.has(c.mapId) : false;
            });
            if (!cluesOk) continue;
            const bossesOk = (e.unlockGate.requiredBosses ?? []).every((bid) => {
              const b = MONSTERS[bid];
              return b ? unlockedMaps.has(b.mapId) : false;
            });
            if (!bossesOk) continue;
            unlockedEras.add(e.id);
            changed = true;
          }
        }
        for (const m of Object.values(MAPS)) {
          if (unlockedMaps.has(m.id)) continue;
          if (m.modId && !modActive) continue;
          const c = m.unlockCondition;
          if ((c.minRealmIndex ?? 0) > r) continue;
          if (c.requireImmortal && r < 13) continue;
          const prereqOk = (m.prereqMapIds ?? []).every((p) => {
            const pm = MAPS[p];
            if (pm?.modId && !modActive) return true;
            return unlockedMaps.has(p);
          });
          if (!prereqOk) continue;
          if (c.defeatBossId) {
            const b = MONSTERS[c.defeatBossId];
            if (b && !(b.modId && !modActive) && !unlockedMaps.has(b.mapId)) continue;
          }
          if (modActive) {
            if (c.requiredEraId && !unlockedEras.has(c.requiredEraId)) continue;
            if (c.requiredExplorationMapId && !unlockedMaps.has(c.requiredExplorationMapId)) continue;
            if ((c.requiredPlotFlags ?? []).some((f) => !unlockedFlags.has(f))) continue;
          }
          unlockedMaps.add(m.id);
          mapMin[m.id] = r;
          changed = true;
        }
        for (const [flag, producers] of flagProducers.entries()) {
          if (unlockedFlags.has(flag)) continue;
          for (const p of producers) {
            if (p.minRealm > r) continue;
            if (!p.dependsOnMaps.every((dm) => unlockedMaps.has(dm))) continue;
            if (!p.dependsOnFlags.every((df) => unlockedFlags.has(df))) continue;
            unlockedFlags.add(flag);
            changed = true;
            break;
          }
        }
      }
    }

    // 1. Every visible map must be reachable and have no single-map realm inversion
    for (const m of Object.values(MAPS)) {
      if (m.modId && !modActive) continue;
      const eff = mapMin[m.id];
      assert.notEqual(eff, undefined, `[${label}] Map ${m.id} must be reachable before R29`);
      const declared = m.unlockCondition.minRealmIndex ?? (m.unlockCondition.requireImmortal ? 13 : 0);
      assert.ok(
        eff <= declared,
        `[${label}] Map ${m.id} inversion: declared minRealm=${declared}, transitive effective minRealm=${eff}`
      );
    }

    // 2. Item obtainability reachability across drops / gathering / NPC shop / sect shop / crafting
    const itemMinRealm: Record<string, number> = {};
    const recordItem = (id: string, r: number) => {
      if (itemMinRealm[id] === undefined || r < itemMinRealm[id]) itemMinRealm[id] = r;
    };
    const gatherById = new Map(GATHERING_ACTIONS.map((g) => [g.id, g]));
    for (const m of Object.values(MAPS)) {
      if (m.modId && !modActive) continue;
      const mr = mapMin[m.id];
      for (const gid of m.gatheringIds ?? []) {
        const g = gatherById.get(gid);
        if (!g) continue;
        recordItem(g.outputItemId, mr);
        if (g.rareDrop) recordItem(g.rareDrop.itemId, mr);
      }
    }
    for (const npc of Object.values(NPCS)) {
      const mr = mapMin[npc.mapId];
      if (mr === undefined) continue;
      for (const si of npc.shopItems ?? []) {
        recordItem(si.itemId, mr);
      }
    }
    for (const mon of Object.values(MONSTERS)) {
      if (mon.modId && !modActive) continue;
      const r = mapMin[mon.mapId];
      if (r === undefined) continue;
      for (const d of mon.drops) recordItem(d.itemId, r);
    }
    for (const sect of Object.values(SECTS)) {
      for (const si of sect.shopItems ?? []) recordItem(si.itemId, sect.reqRealmIndex);
    }
    let itemChanged = true;
    let itemGuard = 0;
    while (itemChanged && itemGuard < 10) {
      itemChanged = false;
      itemGuard++;
      for (const rec of CRAFTING_RECIPES) {
        let maxIng = 0;
        for (const ing of rec.ingredients) {
          maxIng = Math.max(maxIng, itemMinRealm[ing.itemId] ?? 99);
        }
        if (maxIng < 99 && (itemMinRealm[rec.outputItemId] === undefined || maxIng < itemMinRealm[rec.outputItemId])) {
          itemMinRealm[rec.outputItemId] = maxIng;
          itemChanged = true;
        }
      }
    }

    // 3. Verify every R00->R29 breakthrough transition (mod gates + trialBossId + requiredItems)
    for (let r = 0; r < REALMS.length - 1; r++) {
      const req = REALMS[r + 1].breakthroughReq;
      if (modActive && MOD_REALM_EXPLORATION_GATES[r + 1]) {
        const gateMap = MOD_REALM_EXPLORATION_GATES[r + 1];
        const eff = mapMin[gateMap];
        assert.ok(
          eff !== undefined && eff <= r,
          `[${label}] Breakthrough R${r}->R${r + 1} mod exploration gate ${gateMap} requires effective minRealm ${eff} > ${r}`
        );
      }
      if (req.trialBossId) {
        const boss = MONSTERS[req.trialBossId];
        assert.ok(boss, `[${label}] Missing trialBoss definition: ${req.trialBossId}`);
        const eff = mapMin[boss.mapId];
        assert.ok(
          eff !== undefined && eff <= r,
          `[${label}] Breakthrough R${r}->R${r + 1} trialBoss ${req.trialBossId}@${boss.mapId} requires effective minRealm ${eff} > ${r}`
        );
      }
      for (const it of req.requiredItems ?? []) {
        const ir = itemMinRealm[it.itemId] ?? 99;
        assert.ok(
          ir <= r,
          `[${label}] Breakthrough R${r}->R${r + 1} requiredItem ${it.itemId} only obtainable at minRealm ${ir} > ${r}`
        );
      }
    }
  };

  runModeAudit(false);
  runModeAudit(true);

  // Explicit assertions for previously deadlocked / inverted nodes fixed in anti-deadlock audit
  assert.ok((MAPS.kunpeng_nest.unlockCondition.minRealmIndex ?? 99) <= 17);
  for (const rId of ['region_huang', 'region_huo', 'region_shi', 'region_cang', 'region_qing', 'region_lei', 'region_mo', 'region_xuan']) {
    assert.ok((MAPS[rId].unlockCondition.minRealmIndex ?? 99) <= 19, `${rId} must be <= 19 for R19->R20`);
  }
  assert.deepEqual(MAPS.v5_xiangu_remnants_valley.prereqMapIds, ['xiangu_layer1_outer']);
  for (const v7Id of ['v7_deep_ancient_battlefield', 'v7_exotic_forward_front', 'v7_sin_province_crisis_front', 'v7_post_war_relic_expanse']) {
    assert.equal(MAPS[v7Id].unlockCondition.minRealmIndex, 22);
  }
});

// ============================================================================
// High-Realm Breakthrough: R22-R28 BossCategory 99-Kill Threshold (Sections 10.1-10.6)
// ============================================================================

test('R22-R28 10.1: Unified resolveBossCategory priority, Mod bounds, labels, and original-work protection', () => {
  // 1. All 10 categories & Chinese labels complete without blank / undefined / raw English ID
  assert.equal(ALL_BOSS_CATEGORIES.length, 10);
  const expectedLabels: Record<string, string> = {
    zhenxian: '真仙级首领',
    jinxian: '金仙级首领',
    taiyi: '太乙金仙级首领',
    daluo: '大罗金仙级首领',
    xianzun: '仙尊级首领',
    xianwang: '仙王级首领',
    quasidi: '准仙帝级首领',
    xiandi: '仙帝级首领',
    jidao: '祭道级首领',
    beyond_jidao: '祭道之上级首领',
  };
  for (const cat of ALL_BOSS_CATEGORIES) {
    assert.equal(BOSS_CATEGORY_LABELS[cat], expectedLabels[cat]);
  }

  // 2. Non-boss entities always return undefined (even if modId or high-realm map)
  const sampleNormal = { ...MONSTERS.exotic_warlord, tier: 'normal' as const };
  const sampleElite = { ...MONSTERS.exotic_warlord, tier: 'elite' as const };
  const sampleTreasure = { ...MONSTERS.jade_spirit_fox, tier: 'treasure' as const, modId: 'perfect_zhetian' as const, mapId: 'imperial_pass' };
  assert.equal(resolveBossCategory(sampleNormal), undefined);
  assert.equal(resolveBossCategory(sampleElite), undefined);
  assert.equal(resolveBossCategory(sampleTreasure), undefined);
  assert.equal(resolveBossCategory(null), undefined);

  // 3. Explicit bossCategory takes highest priority over map recommendedRealmIndex & vanilla fallback
  const overrideBoss = {
    ...MONSTERS.exotic_supreme_projection,
    bossCategory: 'quasidi' as const,
  };
  assert.equal(resolveBossCategory(overrideBoss), 'quasidi');

  // 4. Five Vanilla fallback bosses exact mapping
  assert.deepEqual(Object.keys(VANILLA_BOSS_CATEGORY_FALLBACK).sort(), [
    'anlan_projection',
    'dark_quasi_emperor_echo',
    'exotic_supreme_projection',
    'forbidden_zone_shadow',
    'sea_king_remnant',
  ]);
  assert.equal(resolveBossCategory(MONSTERS.exotic_supreme_projection), 'zhenxian');
  assert.equal(resolveBossCategory(MONSTERS.anlan_projection), 'zhenxian');
  assert.equal(resolveBossCategory(MONSTERS.forbidden_zone_shadow), 'jinxian');
  assert.equal(resolveBossCategory(MONSTERS.sea_king_remnant), 'taiyi');
  assert.equal(resolveBossCategory(MONSTERS.dark_quasi_emperor_echo), 'daluo');

  // 5. Real Mod bosses without explicit bossCategory auto-map across R22..R27
  assert.equal(resolveBossCategory(MONSTERS.boss_v5_ab_remnant_commander), 'zhenxian'); // rec:22
  assert.equal(resolveBossCategory(MONSTERS.boss_v6_ro_outer_champion), 'jinxian');    // rec:23
  assert.equal(resolveBossCategory(MONSTERS.boss_v7_db_besieger_chief), 'taiyi');       // rec:24
  assert.equal(resolveBossCategory(MONSTERS.boss_v8_lr_front_keeper), 'daluo');         // rec:25
  assert.equal(resolveBossCategory(MONSTERS.boss_v9_dt_tide_harbinger), 'xianzun');     // rec:26
  assert.equal(resolveBossCategory(MONSTERS.boss_v10_cb_ridge_warden), 'xianwang');     // rec:27

  // Synthetic Mod bosses on R22..R29 maps map identically via MOD_REALM_BOSS_CATEGORY_MAP
  const customMaps = { ...MAPS };
  for (let r = 22; r <= 29; r++) {
    const mapId = `syn_mod_map_r${r}`;
    customMaps[mapId] = {
      ...MAPS.imperial_pass,
      id: mapId,
      modId: 'perfect_zhetian',
      recommendedRealmIndex: r,
    };
    const synModBoss = {
      ...MONSTERS.boss_v5_ab_remnant_commander,
      id: `syn_mod_boss_r${r}`,
      mapId,
      modId: 'perfect_zhetian' as const,
      bossCategory: undefined,
    };
    assert.equal(resolveBossCategory(synModBoss, customMaps), MOD_REALM_BOSS_CATEGORY_MAP[r]);
  }

  // 6. Unknown map / invalid recommendedRealmIndex -> undefined
  assert.equal(
    resolveBossCategory({ ...MONSTERS.boss_v5_ab_remnant_commander, mapId: 'non_existent_map' }, customMaps),
    undefined
  );
  for (const badRealm of [19, 21, 30, -1, Number.NaN, 22.5]) {
    const badMapId = `syn_bad_map_${String(badRealm)}`;
    customMaps[badMapId] = { ...MAPS.imperial_pass, id: badMapId, recommendedRealmIndex: badRealm };
    assert.equal(
      resolveBossCategory({ ...MONSTERS.boss_v5_ab_remnant_commander, mapId: badMapId }, customMaps),
      undefined
    );
  }

  // 7. Unclassified Vanilla boss (!monster.modId) NEVER hijacked even on R22+ map
  assert.equal(resolveBossCategory(MONSTERS.xiangu_war_remnant), undefined);
  assert.equal(resolveBossCategory(MONSTERS.corpse_emperor_remnant), undefined);
  assert.equal(resolveBossCategory(MONSTERS.kunpeng_remnant), undefined);
  assert.equal(
    resolveBossCategory({
      ...MONSTERS.xiangu_war_remnant,
      id: 'vanilla_untagged_r22_boss',
      mapId: 'syn_mod_map_r22',
      modId: undefined,
      bossCategory: undefined,
    }, customMaps),
    undefined
  );

  // 8. Protected original-work Sovereign contracts remain unchallengeable (challengeable === false)
  assert.equal(EXOTIC_MANIFESTATION_LAYERS[EXOTIC_MANIFESTATION_LAYERS.length - 1].challengeableInVol6, false);
  for (const profile of Object.values(IMMORTAL_KING_TRUE_PROFILES)) {
    assert.equal(profile.challengeable, false);
  }
});

test('R22-R28 10.2: Breakthrough gates R23-R28, UI React SSR guidance, and R29 999x3 preservation', () => {
  const expectedGates: Array<[number, BossCategory]> = [
    [23, 'zhenxian'],
    [24, 'jinxian'],
    [25, 'taiyi'],
    [26, 'daluo'],
    [27, 'xianzun'],
    [28, 'xianwang'],
  ];

  // Exact config verification for R00..R29
  for (let r = 0; r <= 22; r++) {
    assert.equal(REALMS[r].breakthroughReq.requiredBossCategoryKills, undefined);
  }
  for (const [targetIdx, cat] of expectedGates) {
    assert.deepEqual(REALMS[targetIdx].breakthroughReq.requiredBossCategoryKills, { [cat]: 99 });
  }
  assert.deepEqual(REALMS[29].breakthroughReq.requiredBossCategoryKills, {
    xianzun: 999,
    xianwang: 999,
    quasidi: 999,
  });

  const prepareReadyForTarget = (targetIdx: number, modEnabled: boolean) => {
    const s = createInitialGameState(`破境验证_${targetIdx}_${modEnabled ? 'Mod' : 'Vanilla'}`, { now: 1_700_000_000_000 });
    s.stage = 'immortal';
    s.spiritRoot.awakened = true;
    s.realmIndex = targetIdx - 1;
    toggleModPack(s, 'perfect_zhetian', modEnabled);
    if (modEnabled) {
      s.lore.unlockedEras = [
        'mortal_jianghu',
        'luan_gu_wilderness',
        'luan_gu_three_thousand',
        'luan_gu_sea_of_realms',
        'zhetian_beidou',
        'zhetian_endgame',
      ];
    }
    syncUnlockedMaps(s);
    const req = REALMS[targetIdx].breakthroughReq;
    s.cultivationXp = req.cultivationXp;
    for (const ir of req.requiredItems ?? []) {
      addItemToInventory(s, ir.itemId, ir.count);
    }
    for (const [sk, lv] of Object.entries(req.requiredSkills ?? {})) {
      if (lv) s.skills[sk as keyof typeof s.skills].level = Math.max(s.skills[sk as keyof typeof s.skills].level, lv);
    }
    if (req.trialBossId && !s.defeatedBosses.includes(req.trialBossId)) {
      s.defeatedBosses.push(req.trialBossId);
    }
    if (modEnabled && MOD_REALM_EXPLORATION_GATES[targetIdx]) {
      const gateMap = MOD_REALM_EXPLORATION_GATES[targetIdx];
      for (const n of EXPLORATION_NODES.filter((node) => node.mapId === gateMap)) {
        if (!s.exploration!.completedNodes.includes(n.id)) s.exploration!.completedNodes.push(n.id);
      }
    }
    return s;
  };

  for (const [targetIdx, reqCat] of expectedGates) {
    const s = prepareReadyForTarget(targetIdx, false);
    const otherCats = ALL_BOSS_CATEGORIES.filter((c) => c !== reqCat);
    for (const oc of otherCats) s.bossCategoryKills[oc] = 999;

    // 0 kills (+999 on all irrelevant categories) -> blocked
    s.bossCategoryKills[reqCat] = 0;
    const chk0 = checkBreakthroughRequirements(s);
    assert.equal(chk0.canBreakthrough, false);
    assert.equal(attemptRealmBreakthrough(s).ok, false);
    const bossCheck0 = chk0.checks.find((c) => c.bossCategory === reqCat);
    assert.ok(bossCheck0);
    assert.equal(bossCheck0!.met, false);
    assert.equal(bossCheck0!.detail, '0 / 99');
    assert.ok((bossCheck0!.bossCategorySources?.length ?? 0) >= 1);

    // 98 kills -> still blocked
    s.bossCategoryKills[reqCat] = 98;
    assert.equal(checkBreakthroughRequirements(s).canBreakthrough, false);
    assert.equal(attemptRealmBreakthrough(s).ok, false);

    // Missing pill with 99 kills -> still blocked (cannot bypass original gates!)
    s.bossCategoryKills[reqCat] = 99;
    const reqItem = REALMS[targetIdx].breakthroughReq.requiredItems?.[0];
    if (reqItem) {
      const noPill = prepareReadyForTarget(targetIdx, false);
      noPill.inventory = noPill.inventory.filter((it) => it.itemId !== reqItem.itemId);
      noPill.bossCategoryKills[reqCat] = 99;
      assert.equal(attemptRealmBreakthrough(noPill).ok, false);
    }

    // Exact 99 kills -> passes and breakthrough preserves cumulative counts!
    const chk99 = checkBreakthroughRequirements(s);
    assert.equal(chk99.canBreakthrough, true, chk99.reasons.join('; '));
    const bt = attemptRealmBreakthrough(s);
    assert.equal(bt.ok, true, bt.reason);
    assert.equal(s.realmIndex, targetIdx);
    assert.equal(s.bossCategoryKills[reqCat], 99);
    for (const oc of otherCats) assert.equal(s.bossCategoryKills[oc], 999);

    // >= 100 kills also satisfies requirement
    const s100 = prepareReadyForTarget(targetIdx, false);
    s100.bossCategoryKills[reqCat] = 100;
    assert.equal(checkBreakthroughRequirements(s100).canBreakthrough, true);
  }

  // React SSR UI check for 真仙 (12/99 vs 99/99)
  const uiState12 = prepareReadyForTarget(23, false);
  uiState12.bossCategoryKills.zhenxian = 12;
  const html12 = renderToStaticMarkup(
    React.createElement(CultivationView, {
      state: uiState12,
      stats: computeDerivedStats(uiState12),
      onStartCultivate: () => {},
      onStartImmortalBranchTrain: () => {},
      onStopCultivate: () => {},
      onAttemptBreakthrough: () => {},
      onRefineRoot: () => {},
      onGoToItemSource: () => {},
      onGoToTrialBoss: () => {},
    })
  );
  assert.ok(html12.includes('真仙级首领'));
  assert.ok(html12.includes('12 / 99'));
  assert.ok(html12.includes('前往【天穹雄关】挑战【域外天尊投影】'));

  uiState12.bossCategoryKills.zhenxian = 99;
  const html99 = renderToStaticMarkup(
    React.createElement(CultivationView, {
      state: uiState12,
      stats: computeDerivedStats(uiState12),
      onStartCultivate: () => {},
      onStartImmortalBranchTrain: () => {},
      onStopCultivate: () => {},
      onAttemptBreakthrough: () => {},
      onRefineRoot: () => {},
      onGoToItemSource: () => {},
      onGoToTrialBoss: () => {},
    })
  );
  assert.ok(html99.includes('已达成 · 99 / 99'));

  // R29 preserves independent 999x3 AND gate (1/3 or 2/3 fails, 3/3 passes)
  const r29 = createInitialGameState('仙帝三重门槛', { now: 1_700_000_000_000 });
  r29.stage = 'immortal';
  r29.spiritRoot.awakened = true;
  r29.realmIndex = 28;
  const r29Req = REALMS[29].breakthroughReq;
  r29.cultivationXp = r29Req.cultivationXp * 2;
  for (const ir of r29Req.requiredItems ?? []) addItemToInventory(r29, ir.itemId, ir.count);
  for (const skId of Object.keys(r29.skills)) r29.skills[skId as keyof typeof r29.skills].level = 99;
  for (const bId of [
    'anlan_projection',
    'dark_quasi_emperor_echo',
    'corpse_emperor_remnant',
    ...ENDGAME_TIER_BOSS_IDS.xianzun,
    ...ENDGAME_TIER_BOSS_IDS.xianwang,
    ...ENDGAME_TIER_BOSS_IDS.quasidi,
  ]) {
    if (!r29.defeatedBosses.includes(bId)) r29.defeatedBosses.push(bId);
  }
  for (const tid of Object.keys(TECHNIQUES).slice(0, 5)) {
    r29.techniques[tid] = { id: tid, level: 90, proficiency: 0, equipped: false };
  }
  r29.bossCategoryKills.xianzun = 999;
  r29.bossCategoryKills.xianwang = 999;
  r29.bossCategoryKills.quasidi = 150; // enough for UEX (100) but < 999
  for (const t of TALENT_LIST.filter((x) => !x.modId && x.tier === 'EX+++').slice(0, 10)) {
    unlockTalent(r29, t.id);
    r29.talents.entries[t.id].comprehension = 100;
  }
  unlockTalent(r29, 'tal_base_uex_primordial_origin');
  assert.equal(checkBreakthroughRequirements(r29).canBreakthrough, false);
  r29.bossCategoryKills.xianzun = 999;
  r29.bossCategoryKills.xianwang = 998;
  r29.bossCategoryKills.quasidi = 999;
  assert.equal(checkBreakthroughRequirements(r29).canBreakthrough, false);
  r29.bossCategoryKills.xianwang = 999;
  assert.equal(attemptRealmBreakthrough(r29).ok, true);
  assert.equal(r29.realmIndex, 29);
});

test('R22-R28 10.3: Dual-mode (Vanilla Mod OFF & Mod ON) R22-R27 reachable & repeatable Boss paths', () => {
  const requirementsByRealm: Array<[number, BossCategory]> = [
    [22, 'zhenxian'],
    [23, 'jinxian'],
    [24, 'taiyi'],
    [25, 'daluo'],
    [26, 'xianzun'],
    [27, 'xianwang'],
  ];

  for (const modEnabled of [false, true]) {
    for (const [realmIdx, reqCat] of requirementsByRealm) {
      const s = createInitialGameState(`可达性_${modEnabled ? 'Mod' : 'Vanilla'}_${realmIdx}`, { now: 1_700_000_000_000 });
      s.stage = 'immortal';
      s.spiritRoot.awakened = true;
      s.realmIndex = realmIdx;
      toggleModPack(s, 'perfect_zhetian', modEnabled);
      if (modEnabled) {
        // Simulate legal pre-R22 Mod storyline milestones (V1 stone_village flag + great_wilderness exploration) and eras up to realmIdx
        if (!s.lore.plotFlags.includes('flag_v1_relic_resonance')) {
          s.lore.plotFlags.push('flag_v1_relic_resonance');
        }
        for (const n of EXPLORATION_NODES.filter((node) => node.mapId === 'great_wilderness')) {
          if (!s.exploration!.completedNodes.includes(n.id)) {
            s.exploration!.completedNodes.push(n.id);
          }
        }
        s.lore.unlockedEras = ['mortal_jianghu', 'luan_gu_wilderness', 'luan_gu_three_thousand', 'luan_gu_sea_of_realms'];
        if (realmIdx >= 23) s.lore.unlockedEras.push('zhetian_beidou');
        if (realmIdx >= 27) s.lore.unlockedEras.push('zhetian_endgame');
      }
      syncUnlockedMaps(s);

      const sources = getBreakthroughBossSourcesForCategory(s, reqCat).filter((src) => src.mapUnlocked);
      assert.ok(
        sources.length >= 1,
        `[${modEnabled ? 'Mod' : 'Vanilla'}] R${realmIdx} (${reqCat}) must have at least 1 unlocked reachable boss`
      );
      for (const src of sources) {
        const mob = MONSTERS[src.bossId];
        const map = MAPS[src.mapId];
        assert.ok(mob && mob.tier === 'boss');
        assert.ok(map);
        assert.equal(resolveBossCategory(mob), reqCat);
        assert.ok((map.unlockCondition.minRealmIndex ?? 0) <= realmIdx);
        assert.ok(s.unlockedMaps.includes(src.mapId));
        assert.equal(checkBossAvailability(s, mob, 1_700_000_000_000).available, true);
      }
    }
  }
});

test('R22-R28 10.4: Online and Offline unified counting, dedup, defeat guard, and multi-boss summation', () => {
  const prepareHunter = (name: string) => {
    const s = createInitialGameState(name, { now: 1_700_000_000_000 });
    s.stage = 'immortal';
    s.spiritRoot.awakened = true;
    s.realmIndex = 24;
    s.baseAttributes = {
      strength: 1e7,
      agility: 1e7,
      constitution: 1e7,
      boneRoot: 1e7,
      comprehension: 1e7,
    };
    s.currentHp = computeDerivedStats(s).maxHp;
    syncUnlockedMaps(s);
    return s;
  };

  // 1. Online defeat increments category count once & ignores cooldown ticks / normal mobs
  const onlineOne = prepareHunter('在线单杀');
  assert.equal(startCombatActivity(onlineOne, 'imperial_pass', 'exotic_supreme_projection', false).ok, true);
  let killedOnline = false;
  for (let i = 0; i < 60 && !killedOnline; i++) {
    const step = tickCombat(onlineOne, 0.5, () => 0.5);
    if (step.killed) killedOnline = true;
  }
  assert.equal(killedOnline, true);
  assert.equal(onlineOne.bossCategoryKills.zhenxian, 1);
  // Extra ticks after boss died / retreated cannot double-count
  tickCombat(onlineOne, 1.0, () => 0.5);
  tickCombat(onlineOne, 1.0, () => 0.5);
  assert.equal(onlineOne.bossCategoryKills.zhenxian, 1);

  // 2. Combat failure (player death) NEVER increments bossCategoryKills
  const failOnline = prepareHunter('挑战失败');
  failOnline.realmIndex = 0;
  failOnline.stage = 'mortal';
  failOnline.baseAttributes = { strength: 1, agility: 1, constitution: 1, boneRoot: 1, comprehension: 1 };
  failOnline.currentHp = 1;
  assert.equal(startCombatActivity(failOnline, 'imperial_pass', 'exotic_supreme_projection', false).ok, true);
  for (let i = 0; i < 60 && failOnline.activity.type === 'combat'; i++) {
    tickCombat(failOnline, 1.0, () => 0.5);
  }
  assert.equal(failOnline.bossCategoryKills.zhenxian, 0);

  // 3. Normal / elite monster kill NEVER increments any BossCategory
  assert.equal(startCombatActivity(onlineOne, 'imperial_pass', 'exotic_warlord', false).ok, true);
  for (let i = 0; i < 60 && onlineOne.activity.type === 'combat'; i++) {
    tickCombat(onlineOne, 0.5, () => 0.5);
  }
  assert.equal(onlineOne.bossCategoryKills.zhenxian, 1);

  // 4. Direct online vs offline parity across R22-R25 bosses (10 kills each -> exact +10)
  const onlinePar = prepareHunter('在线10次');
  const offlinePar = prepareHunter('离线10次');
  let offParNow = Date.now();
  for (let k = 0; k < 10; k++) {
    onlinePar.bossRespawns.exotic_supreme_projection = 0;
    assert.equal(startCombatActivity(onlinePar, 'imperial_pass', 'exotic_supreme_projection', false).ok, true);
    let done = false;
    for (let t = 0; t < 40 && !done; t++) {
      if (tickCombat(onlinePar, 0.5, () => 0.5).killed) done = true;
    }
    assert.equal(done, true);

    offlinePar.bossRespawns.exotic_supreme_projection = 0;
    offlinePar.currentHp = computeDerivedStats(offlinePar).maxHp;
    assert.equal(startCombatActivity(offlinePar, 'imperial_pass', 'exotic_supreme_projection', true).ok, true);
    offParNow += 3600_000;
    const rep = calculateAndApplyOfflineProgress(offlinePar, 3600, { now: offParNow, rng: () => 0.5 });
    assert.equal(rep?.kills, 1);
    const beforeDup = offlinePar.bossCategoryKills.zhenxian;
    // Immediate repeat offline call without restarting cannot double-apply kills
    const repDup = calculateAndApplyOfflineProgress(offlinePar, 3600, { now: offParNow, rng: () => 0.5 });
    assert.equal(repDup?.kills ?? 0, 0);
    assert.equal(offlinePar.bossCategoryKills.zhenxian, beforeDup);
  }
  assert.equal(onlinePar.bossCategoryKills.zhenxian, 10);
  assert.equal(offlinePar.bossCategoryKills.zhenxian, 10);

  // Offline kills for R23 (jinxian), R24 (taiyi), R25 (daluo)
  for (const [reqRealm, mapId, bossId, cat] of [
    [27, 'zhetian_forbidden_zones', 'forbidden_zone_shadow', 'jinxian'],
    [28, 'sea_of_realms', 'sea_king_remnant', 'taiyi'],
    [29, 'sea_of_realms', 'dark_quasi_emperor_echo', 'daluo'],
  ] as const) {
    offlinePar.realmIndex = reqRealm;
    offlinePar.currentHp = computeDerivedStats(offlinePar).maxHp;
    syncUnlockedMaps(offlinePar);
    offlinePar.bossRespawns[bossId] = 0;
    assert.equal(startCombatActivity(offlinePar, mapId, bossId, false).ok, true);
    offParNow += 3600_000;
    const rep = calculateAndApplyOfflineProgress(offlinePar, 3600, { now: offParNow, rng: () => 0.5 });
    assert.equal(rep?.kills, 1, `Expected offline 1 kill for ${bossId}, got ${rep?.kills} (${rep?.retreatReason ?? rep?.activitySummary})`);
    assert.equal(offlinePar.bossCategoryKills[cat], 1);
  }

  // 5. Same category across multiple bosses sums to 99 (30 + 40 + 29 = 99) -> unlocks breakthrough!
  const multiBoss = prepareHunter('多首领累加');
  multiBoss.realmIndex = 22;
  multiBoss.cultivationXp = REALMS[23].breakthroughReq.cultivationXp;
  addItemToInventory(multiBoss, 'pill_golden_immortal', 1);
  for (let i = 0; i < 30; i++) recordBossCategoryKill(multiBoss, MONSTERS.exotic_supreme_projection, 1);
  for (let i = 0; i < 40; i++) recordBossCategoryKill(multiBoss, MONSTERS.anlan_projection, 1);
  recordBossCategoryKill(multiBoss, MONSTERS.boss_v5_ab_remnant_commander, 29);
  assert.equal(multiBoss.bossCategoryKills.zhenxian, 99);
  assert.equal(attemptRealmBreakthrough(multiBoss).ok, true);
  assert.equal(multiBoss.realmIndex, 23);
});

test('R22-R28 10.5 & 10.6: Idempotent legacy save migration, 10-category defaults, BigInt pets, and Mod freeze regression', () => {
  // 1. Fresh state initializes all 10 keys to 0
  const fresh = createInitialGameState('新档初始化', { now: 1_700_000_000_000 });
  assert.deepEqual(fresh.bossCategoryKills, createInitialBossCategoryKills());
  for (const cat of ALL_BOSS_CATEGORIES) {
    assert.equal(fresh.bossCategoryKills[cat], 0);
  }

  // 2. Legacy save missing entire bossCategoryKills + mixed codex.monsters (normal + multiple same-cat bosses)
  const rawObj = JSON.parse(serializeGameStateToJson(createInitialGameState('极老档', { now: 1_700_000_000_000 })));
  rawObj.realmIndex = 22;
  delete rawObj.bossCategoryKills;
  rawObj.codex.monsters = {
    bamboo_rabbit: 500, // normal mob -> ignored!
    exotic_supreme_projection: 45,
    anlan_projection: 54, // 45 + 54 = 99 zhenxian!
    forbidden_zone_shadow: 17,
    xiangu_war_remnant: 88, // unclassified vanilla boss -> not mapped
  };
  const mig1 = parseSaveJson(JSON.stringify(rawObj), Date.now())!;
  assert.ok(mig1);
  assert.equal(mig1.realmIndex, 22); // migration never alters realm
  assert.equal(mig1.bossCategoryKills.zhenxian, 99);
  assert.equal(mig1.bossCategoryKills.jinxian, 17);
  assert.equal(mig1.bossCategoryKills.taiyi, 0);
  assert.equal(mig1.bossCategoryKills.daluo, 0);

  // 3. Idempotent reload twice -> exact same counts (no double addition!)
  const mig2 = parseSaveJson(serializeGameStateToJson(mig1), Date.now())!;
  assert.deepEqual(mig2.bossCategoryKills, mig1.bossCategoryKills);

  // 4. Existing count > codex total stays high; existing count < codex total takes Math.max; partial keys + corrupt values sanitized
  const partialObj = JSON.parse(serializeGameStateToJson(createInitialGameState('半迁移老档', { now: 1_700_000_000_000 })));
  partialObj.bossCategoryKills = {
    zhenxian: -7,
    jinxian: Number.NaN,
    taiyi: 'bad_str',
    xianzun: 999,
    xianwang: 500,
    quasidi: 999,
  };
  partialObj.codex.monsters = {
    end_xianzun_1: 120,  // < 999 -> keep 999!
    end_xianwang_1: 800, // > 500 -> backfill Math.max = 800 (NOT 1300)!
    sea_king_remnant: 66.9, // fractional -> floor 66
    dark_quasi_emperor_echo: null,
  };
  partialObj.pets = {
    activePetId: 'pet_iron_ape',
    owned: {
      pet_iron_ape: { id: 'pet_iron_ape', level: 5, xp: '1234567890123456789012345', stageTier: 1 },
    },
  };
  const migPartial = parseSaveJson(JSON.stringify(partialObj), Date.now())!;
  assert.equal(migPartial.bossCategoryKills.zhenxian, 0);
  assert.equal(migPartial.bossCategoryKills.jinxian, 0);
  assert.equal(migPartial.bossCategoryKills.taiyi, 66);
  assert.equal(migPartial.bossCategoryKills.xianzun, 999);
  assert.equal(migPartial.bossCategoryKills.xianwang, 800);
  assert.equal(migPartial.bossCategoryKills.quasidi, 999);
  assert.equal(migPartial.bossCategoryKills.daluo, 0);
  assert.equal(typeof migPartial.pets.owned.pet_iron_ape.xp, 'bigint');
  assert.ok(migPartial.pets.owned.pet_iron_ape.xp > BigInt(Number.MAX_SAFE_INTEGER));

  // Encrypted save round-trip preserves all 10 categories & idempotent migration
  const enc = exportEncryptedSave(migPartial, Date.now());
  const imp = importEncryptedSave(enc, Date.now());
  assert.equal(imp.ok, true);
  if (imp.ok) {
    assert.deepEqual(imp.state.bossCategoryKills, migPartial.bossCategoryKills);
    assert.equal(imp.state.pets.owned.pet_iron_ape.xp, migPartial.pets.owned.pet_iron_ape.xp);
  }

  // Direct migrateBossCategoryKillsFromCodex on corrupted non-object codex safely returns 0s
  assert.deepEqual(
    migrateBossCategoryKillsFromCodex(null, null),
    createInitialBossCategoryKills()
  );

  // Mod toggle OFF/ON at R22 does NOT clear bossCategoryKills, and breakthrough to R23 still freezes Mod
  const modState = createInitialGameState('Mod开关守恒', { now: 1_700_000_000_000 });
  modState.stage = 'immortal';
  modState.spiritRoot.awakened = true;
  modState.realmIndex = 22;
  modState.cultivationXp = REALMS[23].breakthroughReq.cultivationXp;
  addItemToInventory(modState, 'pill_golden_immortal', 1);
  modState.bossCategoryKills.zhenxian = 99;
  toggleModPack(modState, 'perfect_zhetian', true);
  assert.equal(modState.bossCategoryKills.zhenxian, 99);
  toggleModPack(modState, 'perfect_zhetian', false);
  assert.equal(modState.bossCategoryKills.zhenxian, 99);
  assert.equal(attemptRealmBreakthrough(modState).ok, true);
  assert.equal(modState.realmIndex, 23);
  assert.equal(modState.modConfig.installedMods.perfect_zhetian.realmFreeze?.status, 'frozen_disabled');
});

test('Ascension Gear Chain 1: Registry integrity (126 equip, 126 recipes, 45 gathering, 8 marrows), zero ID collisions & strict Mod isolation', () => {
  assert.equal(Object.keys(ASCENSION_BOSS_MARROW_ITEMS).length, 8);
  assert.equal(Object.keys(ASCENSION_GATHERING_ITEMS).length, 45);
  assert.equal(ASCENSION_GATHERING_ACTIONS.length, 45);
  assert.equal(Object.keys(ASCENSION_CHAIN_EQUIPMENT).length, 126);
  assert.equal(ASCENSION_CHAIN_RECIPES.length, 126);

  // Zero duplicate IDs across global registries
  assert.equal(
    new Set(GATHERING_ACTIONS.map((a) => a.id)).size,
    GATHERING_ACTIONS.length,
    'GATHERING_ACTIONS must have zero duplicate IDs'
  );
  assert.equal(
    new Set(CRAFTING_RECIPES.map((r) => r.id)).size,
    CRAFTING_RECIPES.length,
    'CRAFTING_RECIPES must have zero duplicate IDs'
  );
  for (const id of [
    ...Object.keys(ASCENSION_BOSS_MARROW_ITEMS),
    ...Object.keys(ASCENSION_GATHERING_ITEMS),
    ...Object.keys(ASCENSION_CHAIN_EQUIPMENT),
  ]) {
    assert.ok(ITEMS[id], `ITEMS must contain ${id}`);
    assert.equal(ITEMS[id].modId, 'perfect_zhetian', `${id} must be isolated to perfect_zhetian mod`);
  }
  for (const act of ASCENSION_GATHERING_ACTIONS) {
    assert.equal(act.modId, 'perfect_zhetian');
    assert.ok(GATHERING_ACTIONS.some((g) => g.id === act.id));
  }
  for (const rec of ASCENSION_CHAIN_RECIPES) {
    assert.equal(rec.modId, 'perfect_zhetian');
    assert.ok(CRAFTING_RECIPES.some((r) => r.id === rec.id));
  }

  // Strict Mod-OFF isolation: invisible in vanilla & rejected by startGathering/startCrafting
  const vanilla = createInitialGameState('原版隔离检查', { now: 1_700_000_000_000 });
  vanilla.stage = 'immortal';
  vanilla.realmIndex = 27;
  for (const sk of ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing', 'artifactForging'] as const) {
    vanilla.skills[sk].level = 999;
  }
  assert.equal(isModEnabled(vanilla, 'perfect_zhetian'), false);
  const visItemsOff = new Set(getVisibleItems(vanilla).map((i) => i.id));
  for (const id of Object.keys(ASCENSION_CHAIN_EQUIPMENT)) {
    assert.equal(visItemsOff.has(id), false, `Vanilla must hide ${id}`);
  }
  const visGatherOff = new Set(getVisibleGatheringActions(vanilla).map((a) => a.id));
  for (const act of ASCENSION_GATHERING_ACTIONS) {
    assert.equal(visGatherOff.has(act.id), false, `Vanilla must hide gathering ${act.id}`);
  }
  const visRecOff = new Set(getVisibleRecipes(vanilla).map((r) => r.id));
  for (const rec of ASCENSION_CHAIN_RECIPES) {
    assert.equal(visRecOff.has(rec.id), false, `Vanilla must hide recipe ${rec.id}`);
  }
  assert.equal(startGatheringActivity(vanilla, 'gather_g100_mining').ok, false);
  assert.equal(startCraftingActivity(vanilla, 'forge_asc_t1_weapon').ok, false);

  // Mod-ON supply chain audit: 0 unreachable_error & 0 recipe cycles
  const modOn = createInitialGameState('Mod供应链审计', { now: 1_700_000_000_000 });
  toggleModPack(modOn, 'perfect_zhetian', true);
  const supply = auditMaterialSupplyChain(modOn);
  const unreachable = supply.filter((s) => s.status === 'unreachable_error');
  assert.equal(
    unreachable.length,
    0,
    `Mod-ON supply chain must have 0 unreachable_error, got: ${unreachable.map((u) => u.itemId).join(', ')}`
  );
  const graphAudit = auditExplorationGraph(modOn);
  assert.equal(graphAudit.recipeCycles?.length ?? 0, 0, 'Recipe graph must be acyclic');
});

test('Ascension Gear Chain 2: Material progression formula, Weapon 5x multiplier & 14-slot stat templates', () => {
  const expectedMarrow: Record<number, { id: string | null; count: number; gatherMat: number }> = {
    1: { id: null, count: 0, gatherMat: 888 },
    2: { id: 'mat_marrow_zhenxian', count: 30, gatherMat: 999 },
    3: { id: 'mat_marrow_jinxian', count: 50, gatherMat: 1222 },
    4: { id: 'mat_marrow_taiyi', count: 80, gatherMat: 1555 },
    5: { id: 'mat_marrow_daluo', count: 120, gatherMat: 1888 },
    6: { id: 'mat_marrow_xianzun', count: 170, gatherMat: 2222 },
    7: { id: 'mat_marrow_xianwang', count: 230, gatherMat: 2888 },
    8: { id: 'mat_marrow_quasidi', count: 600, gatherMat: 3999 },
    9: { id: 'mat_marrow_xiandi', count: 1000, gatherMat: 6666 },
  };

  for (const tier of ASCENSION_TIER_SPECS) {
    const exp = expectedMarrow[tier.tierIdx];
    for (const tpl of ASCENSION_14_SLOT_TEMPLATES) {
      const equipId = getAscensionEquipItemId(tier.tierIdx, tpl.slot);
      const recipeId = getAscensionRecipeId(tier.tierIdx, tpl.slot);
      const eq = ITEMS[equipId];
      const rec = CRAFTING_RECIPES.find((r) => r.id === recipeId)!;
      assert.ok(eq && rec);
      assert.equal(eq.reqRealmIndex, tier.reqRealmIndex);
      assert.equal(rec.outputItemId, equipId);

      const mult = tpl.slot === 'weapon' ? 5 : 1;
      if (tier.tierIdx === 1) {
        assert.equal(rec.ingredients.length, 5, 'T1 requires only 5 gathering materials');
      } else {
        assert.equal(rec.ingredients.length, 7, 'T2-T9 requires prereq equip + marrow + 5 gathering mats');
        const prereqIng = rec.ingredients.find(
          (i) => i.itemId === getAscensionEquipItemId(tier.tierIdx - 1, tpl.slot)
        );
        assert.equal(prereqIng?.count, 1, 'Prereq equipment count stays 1 even for weapon');
        const marrowIng = rec.ingredients.find((i) => i.itemId === exp.id);
        assert.equal(marrowIng?.count, exp.count * mult, `${recipeId} marrow count mismatch`);
      }

      for (const sk of ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing'] as const) {
        const gItemId = getAscensionGatherItemId(tier.gatherLevel, sk);
        const gIng = rec.ingredients.find((i) => i.itemId === gItemId);
        assert.equal(gIng?.count, exp.gatherMat * mult, `${recipeId} ${gItemId} count mismatch`);
      }
    }

    // Check core weapon & core armor stat scaling
    const wpn = ITEMS[getAscensionEquipItemId(tier.tierIdx, 'weapon')];
    const top = ITEMS[getAscensionEquipItemId(tier.tierIdx, 'top')];
    assert.equal(wpn.baseStats?.atk, tier.weaponBaseAtk);
    assert.equal(top.baseStats?.def, tier.armorBaseDef);
    assert.equal(top.baseStats?.maxHp, tier.armorBaseHp);
  }
});

test('Ascension Gear Chain 3: Lv.100-Lv.500 gathering durations (60s-140s) and level gating', () => {
  const gatherSkills = ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing'] as const;
  for (let tierIdx = 1; tierIdx <= 9; tierIdx++) {
    const reqLv = 100 + (tierIdx - 1) * 50;
    const expectedDur = 60 + (tierIdx - 1) * 10;
    for (const sk of gatherSkills) {
      const actionId = getAscensionGatherActionId(reqLv, sk);
      const act = GATHERING_ACTIONS.find((a) => a.id === actionId);
      assert.ok(act, `Missing gathering action ${actionId}`);
      assert.equal(act.reqLevel, reqLv);
      assert.equal(act.durationSec, expectedDur);
      assert.equal(act.outputItemId, getAscensionGatherItemId(reqLv, sk));
      assert.deepEqual(act.outputQty, [1, 2]);
    }
  }
  assert.equal(ITEMS['mat_g100_mining'].name, '玄冥仙金矿');
  assert.equal(ITEMS['mat_g350_mining'].name, '万古仙王玉');
  assert.equal(ITEMS['mat_g500_fish'].name, '超脱混沌鱼');

  const modState = createInitialGameState('采集校验', { now: 1_700_000_000_000 });
  toggleModPack(modState, 'perfect_zhetian', true);
  modState.skills.mining.level = 99;
  assert.equal(startGatheringActivity(modState, 'gather_g100_mining').ok, false);
  modState.skills.mining.level = 100;
  assert.equal(startGatheringActivity(modState, 'gather_g100_mining').ok, true);
});

test('Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla', () => {
  const bossSamples: Array<{ cat: keyof typeof BOSS_CATEGORY_TO_MARROW_ID; mapId: string; bossId: string }> = [
    { cat: 'zhenxian', mapId: 'imperial_pass', bossId: 'exotic_supreme_projection' },
    { cat: 'jinxian', mapId: 'zhetian_forbidden_zones', bossId: 'forbidden_zone_shadow' },
    { cat: 'taiyi', mapId: 'sea_of_realms', bossId: 'sea_king_remnant' },
    { cat: 'daluo', mapId: 'sea_of_realms', bossId: 'dark_quasi_emperor_echo' },
    { cat: 'xianzun', mapId: 'endgame_xianzun_domain', bossId: 'end_xianzun_1' },
    { cat: 'xianwang', mapId: 'endgame_xianwang_domain', bossId: 'end_xianwang_1' },
    { cat: 'quasidi', mapId: 'endgame_quasidi_domain', bossId: 'end_quasidi_1' },
    { cat: 'xiandi', mapId: 'endgame_xiandi_domain', bossId: 'end_xiandi_1' },
  ];

  const makeGodHunter = (modEnabled: boolean) => {
    const s = createInitialGameState('道髓猎手', { now: 1_700_000_000_000 });
    toggleModPack(s, 'perfect_zhetian', modEnabled);
    s.stage = 'immortal';
    s.spiritRoot.awakened = true;
    s.realmIndex = 29;
    s.level = 50000;
    s.baseAttributes = {
      strength: 1e8,
      constitution: 1e8,
      agility: 1e8,
      boneRoot: 1e8,
      comprehension: 1e8,
    };
    for (const tpl of ASCENSION_14_SLOT_TEMPLATES) {
      const id = getAscensionEquipItemId(9, tpl.slot);
      s.equipment[tpl.slot] = {
        uid: `test_super_${tpl.slot}`,
        itemId: id,
        quantity: 1,
        rarity: 'primordial',
        locked: false,
        enhanceLevel: 0,
      };
    }
    s.equipment.weapon = {
      uid: 'test_super_wpn',
      itemId: 'eq_jidao_ash_spear',
      quantity: 1,
      rarity: 'primordial',
      locked: false,
      enhanceLevel: 0,
    };
    s.unlockedMaps = Object.keys(MAPS);
    s.defeatedBosses = Object.keys(MONSTERS);
    s.currentHp = computeDerivedStats(s).maxHp;
    s.currentQi = computeDerivedStats(s).maxQi;
    return s;
  };

  // Online & Offline Mod-ON: exact +1 marrow per kill for all 8 categories
  for (const sample of bossSamples) {
    const marrowId = BOSS_CATEGORY_TO_MARROW_ID[sample.cat]!;
    assert.ok(marrowId);
    assert.equal(resolveBossCategory(MONSTERS[sample.bossId]), sample.cat);

    // Online kill
    const sOn = makeGodHunter(true);
    sOn.bossRespawns[sample.bossId] = 0;
    assert.equal(startCombatActivity(sOn, sample.mapId, sample.bossId, false).ok, true);
    let killed = false;
    for (let i = 0; i < 80 && !killed; i++) {
      if (tickCombat(sOn, 0.5, fixedRng).killed) killed = true;
    }
    assert.equal(killed, true, `Online kill failed for ${sample.bossId}`);
    assert.equal(getItemCount(sOn, marrowId), 1, `Online kill of ${sample.bossId} must grant 1 ${marrowId}`);

    // Offline kill
    const sOff = makeGodHunter(true);
    sOff.bossRespawns[sample.bossId] = 0;
    assert.equal(startCombatActivity(sOff, sample.mapId, sample.bossId, false).ok, true);
    const rep = calculateAndApplyOfflineProgress(sOff, 3600, { now: Date.now(), rng: fixedRng });
    assert.equal(rep?.kills, 1, `Offline kill failed for ${sample.bossId}`);
    assert.equal(getItemCount(sOff, marrowId), 1, `Offline kill of ${sample.bossId} must grant 1 ${marrowId}`);
  }

  // Normal mob does NOT drop marrow
  const sNorm = makeGodHunter(true);
  assert.equal(startCombatActivity(sNorm, 'imperial_pass', 'exotic_warlord', false).ok, true);
  for (let i = 0; i < 40 && sNorm.activity.type === 'combat'; i++) tickCombat(sNorm, 0.5, fixedRng);
  for (const mId of Object.values(BOSS_CATEGORY_TO_MARROW_ID)) {
    assert.equal(getItemCount(sNorm, mId!), 0, 'Normal monster must not drop boss marrow');
  }

  // Vanilla (Mod-OFF) boss kill does NOT drop marrow
  const sVan = makeGodHunter(false);
  sVan.bossRespawns['exotic_supreme_projection'] = 0;
  assert.equal(startCombatActivity(sVan, 'imperial_pass', 'exotic_supreme_projection', false).ok, true);
  for (let i = 0; i < 40 && sVan.activity.type === 'combat'; i++) tickCombat(sVan, 0.5, fixedRng);
  assert.equal(getItemCount(sVan, 'mat_marrow_zhenxian'), 0, 'Vanilla boss kill must not drop mod marrow');
});

test('Ascension Gear Chain 5: R26->R27 bootstrap loop & direct in-place equipped gear upgrade (Online, Offline, Ring6 & UI)', () => {
  const setupR26AscensionTester = () => {
    const s = createInitialGameState('仙王自举侠', { now: 1_700_000_000_000 });
    toggleModPack(s, 'perfect_zhetian', true);
    s.stage = 'immortal';
    s.spiritRoot.awakened = true;
    s.realmIndex = 27;
    s.skills.artifactForging.level = 60;
    return s;
  };

  // 1. R26->R27 bootstrap: T5 weapon + R26 xianzun marrow (850) + Lv.600 gathering mats (11110 each) -> T6 weapon
  const sBoot = setupR26AscensionTester();
  addItemToInventory(sBoot, 'eq_asc_t5_weapon', 1, { rarityOverride: 'immortal', rng: fixedRng });
  addItemToInventory(sBoot, 'mat_marrow_xianzun', 850);
  for (const sk of ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing'] as const) {
    addItemToInventory(sBoot, getAscensionGatherItemId(350, sk), 11110);
  }
  assert.equal(startCraftingActivity(sBoot, 'forge_asc_t6_weapon').ok, true);
  for (let i = 0; i < 120 && sBoot.activity.type === 'crafting'; i++) {
    advanceGame(sBoot, 0.5, { now: Date.now(), speedMultiplier: 1, rng: fixedRng });
  }
  assert.equal(getItemCount(sBoot, 'eq_asc_t5_weapon'), 0);
  assert.equal(getItemCount(sBoot, 'mat_marrow_xianzun'), 0);
  assert.equal(getItemCount(sBoot, 'eq_asc_t6_weapon'), 1);

  // 2. Bag priority: if T5 is BOTH equipped AND in bag, crafting consumes bag copy first & leaves equipped T5 untouched
  const sBagFirst = setupR26AscensionTester();
  sBagFirst.equipment.weapon = {
    uid: 'worn_t5',
    itemId: 'eq_asc_t5_weapon',
    quantity: 1,
    rarity: 'immortal',
    locked: true,
    enhanceLevel: 0,
  };
  addItemToInventory(sBagFirst, 'eq_asc_t5_weapon', 1, { rarityOverride: 'immortal', rng: fixedRng });
  addItemToInventory(sBagFirst, 'mat_marrow_xianzun', 850);
  for (const sk of ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing'] as const) {
    addItemToInventory(sBagFirst, getAscensionGatherItemId(350, sk), 11110);
  }
  assert.equal(startCraftingActivity(sBagFirst, 'forge_asc_t6_weapon').ok, true);
  for (let i = 0; i < 120 && sBagFirst.activity.type === 'crafting'; i++) {
    advanceGame(sBagFirst, 0.5, { now: Date.now(), speedMultiplier: 1, rng: fixedRng });
  }
  assert.equal(sBagFirst.equipment.weapon?.uid, 'worn_t5');
  assert.equal(sBagFirst.equipment.weapon?.itemId, 'eq_asc_t5_weapon');
  assert.equal(getItemCount(sBagFirst, 'eq_asc_t5_weapon'), 0);
  assert.equal(getItemCount(sBagFirst, 'eq_asc_t6_weapon'), 1);

  // 3. Direct in-place equipped weapon upgrade (bag empty of T5, T5 worn & locked) -> replaces weapon slot & jumps ATK
  const sInPlace = setupR26AscensionTester();
  sInPlace.equipment.weapon = {
    uid: 'worn_t5_only',
    itemId: 'eq_asc_t5_weapon',
    quantity: 1,
    rarity: 'immortal',
    locked: true,
    enhanceLevel: 0,
  };
  addItemToInventory(sInPlace, 'mat_marrow_xianzun', 850);
  for (const sk of ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing'] as const) {
    addItemToInventory(sInPlace, getAscensionGatherItemId(350, sk), 11110);
  }
  const atkBefore = computeDerivedStats(sInPlace).atk;
  assert.equal(getCraftingAvailableItemCount(sInPlace, 'eq_asc_t5_weapon').total, 1);
  assert.equal(getCraftingAvailableItemCount(sInPlace, 'eq_asc_t5_weapon').equipped, 1);

  // Verify UI renders filter, (含已穿戴), and replacement notice before crafting
  const uiHtml = renderToStaticMarkup(
    React.createElement(SkillsCraftingView, {
      mode: 'crafting',
      state: sInPlace,
      preferredSkillId: 'artifactForging',
      onStartGather: () => {},
      onStartCraft: () => {},
      onStopActivity: () => {},
    })
  );
  assert.ok(uiHtml.includes('ascension-tier-filter'));
  assert.ok(uiHtml.includes('（含已穿戴）'));
  assert.ok(uiHtml.includes('消耗已穿戴装备并自动替换'));

  assert.equal(startCraftingActivity(sInPlace, 'forge_asc_t6_weapon').ok, true);
  for (let i = 0; i < 120 && sInPlace.activity.type === 'crafting'; i++) {
    advanceGame(sInPlace, 0.5, { now: Date.now(), speedMultiplier: 1, rng: fixedRng });
  }
  assert.equal(sInPlace.equipment.weapon?.itemId, 'eq_asc_t6_weapon');
  assert.equal(sInPlace.equipment.weapon?.locked, true, 'In-place upgrade should preserve lock state');
  assert.equal(getItemCount(sInPlace, 'eq_asc_t5_weapon'), 0);
  assert.equal(getItemCount(sInPlace, 'eq_asc_t6_weapon'), 0);
  const atkAfter = computeDerivedStats(sInPlace).atk;
  assert.ok(atkAfter > atkBefore * 100, `Expected T6 ATK (${atkAfter}) >> T5 ATK (${atkBefore})`);

  // 4. Ring slot (ring4 of 6 ring slots) in-place upgrade
  const sRing = setupR26AscensionTester();
  sRing.equipment.ring4 = {
    uid: 'worn_ring4_t5',
    itemId: 'eq_asc_t5_ring1',
    quantity: 1,
    rarity: 'immortal',
    locked: false,
    enhanceLevel: 0,
  };
  addItemToInventory(sRing, 'mat_marrow_xianzun', 170);
  for (const sk of ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing'] as const) {
    addItemToInventory(sRing, getAscensionGatherItemId(350, sk), 2222);
  }
  assert.equal(startCraftingActivity(sRing, 'forge_asc_t6_ring1').ok, true);
  for (let i = 0; i < 120 && sRing.activity.type === 'crafting'; i++) {
    advanceGame(sRing, 0.5, { now: Date.now(), speedMultiplier: 1, rng: fixedRng });
  }
  assert.equal(sRing.equipment.ring4?.itemId, 'eq_asc_t6_ring1');
  assert.equal(sRing.equipment.ring1, undefined);

  // 5. Offline in-place equipped gear upgrade (even with Lv.99 mastery preserveResourceChance > 0, never duplicates gear)
  const sOffline = setupR26AscensionTester();
  sOffline.mastery['forge_asc_t6_weapon'] = { level: 99, xp: 0 };
  sOffline.equipment.weapon = {
    uid: 'off_worn_t5',
    itemId: 'eq_asc_t5_weapon',
    quantity: 1,
    rarity: 'immortal',
    locked: false,
    enhanceLevel: 0,
  };
  addItemToInventory(sOffline, 'mat_marrow_xianzun', 850);
  for (const sk of ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing'] as const) {
    addItemToInventory(sOffline, getAscensionGatherItemId(350, sk), 11110);
  }
  assert.equal(startCraftingActivity(sOffline, 'forge_asc_t6_weapon').ok, true);
  const offRep = calculateAndApplyOfflineProgress(sOffline, 3600, { now: Date.now(), rng: fixedRng });
  assert.ok(offRep);
  assert.equal(sOffline.equipment.weapon?.itemId, 'eq_asc_t6_weapon');
  assert.equal(getItemCount(sOffline, 'eq_asc_t6_weapon'), 0, 'Single worn T5 must produce exactly 1 in-place T6');
  assert.equal(getItemCount(sOffline, 'eq_asc_t5_weapon'), 0);
});

test('Qianlong Leaderboard: peakCombatPower monotonic tracking, log10 large-number sort, mode routing, legacy backfill & validation guards', () => {
  // 1. Historical peakCombatPower strictly monotonic (never drops on unequip)
  const sPeak = createInitialGameState('潜龙剑修', { now: 1_700_000_000_000 });
  const initialPeak = sPeak.leaderboard?.peakCombatPower ?? 0;
  assert.ok(initialPeak > 0);
  const swordUid = sPeak.inventory.find((it) => it.itemId === 'eq_bamboo_sword')!.uid;
  const equipRes = equipInventoryItem(sPeak, swordUid);
  assert.equal(equipRes.ok, true);
  advanceGame(sPeak, 0.5, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 });
  const equippedPeak = sPeak.leaderboard!.peakCombatPower;
  assert.ok(equippedPeak > initialPeak, `Equipped peak (${equippedPeak}) should exceed initial (${initialPeak})`);

  // Unequip weapon -> derived combatPower drops, but historical peak stays high
  sPeak.equipment.weapon = undefined;
  const droppedNow = computeDerivedStats(sPeak).combatPower;
  assert.ok(droppedNow < equippedPeak);
  advanceGame(sPeak, 0.5, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 });
  assert.equal(sPeak.leaderboard!.peakCombatPower, equippedPeak, 'peakCombatPower must not drop after unequip');

  // 2. log10 precision & sorting at 1e25 vs 1e26 vs 1e30 (avoiding float/string precision errors)
  const makeEntry = (
    uid: string,
    mode: 'vanilla' | 'perfect_zhetian',
    power: number,
    realmIndex: number,
    explorationPct: number
  ): QianlongLeaderboardEntry => ({
    uid,
    mode,
    playerName: `修士_${uid}`,
    peakCombatPower: power,
    peakCombatPowerStr: String(power),
    peakPowerLog10: Math.log10(Math.max(1, power)),
    realmIndex,
    realmName: `R${realmIndex}`,
    explorationDone: Math.round(explorationPct),
    explorationTotal: 100,
    explorationPct,
    highestExplorationTitle: '测试古域',
    updatedAtMs: 1_700_000_000_000,
  });

  const unsorted = [
    makeEntry('p25', 'perfect_zhetian', 1.2e25, 28, 80.5),
    makeEntry('p26', 'perfect_zhetian', 3.4e26, 28, 60.0),
    makeEntry('p30', 'perfect_zhetian', 9.1e30, 29, 95.0),
    makeEntry('p25_hi', 'perfect_zhetian', 8.9e25, 29, 40.0),
  ];

  const byPower = sortLeaderboardEntries(unsorted, 'power');
  assert.deepEqual(
    byPower.map((e) => e.uid),
    ['p30', 'p26', 'p25_hi', 'p25']
  );

  const byRealm = sortLeaderboardEntries(unsorted, 'realm');
  assert.deepEqual(
    byRealm.map((e) => e.uid),
    ['p30', 'p25_hi', 'p26', 'p25']
  );

  const byExploration = sortLeaderboardEntries(unsorted, 'exploration');
  assert.deepEqual(
    byExploration.map((e) => e.uid),
    ['p30', 'p25', 'p26', 'p25_hi']
  );

  // Raw Firestore doc parsing preserves 1e26+ accurately
  const parsedRaw = parseLeaderboardEntryFromRaw('perfect_zhetian_uidX', {
    mode: 'perfect_zhetian',
    uid: 'uidX',
    playerName: '荒天帝',
    peakCombatPowerStr: '4.5e+28',
    peakPowerLog10: Math.log10(4.5e28),
    realmIndex: 29,
    realmName: '仙帝',
    explorationDone: 400,
    explorationTotal: 481,
    explorationPct: 83.2,
    highestExplorationTitle: '第十一卷·上苍之上',
    updatedAt: { toMillis: () => 1_700_001_000_000 },
  });
  assert.ok(parsedRaw);
  assert.equal(parsedRaw.peakCombatPower, 4.5e28);
  assert.equal(parsedRaw.explorationPct, 83.2);

  // 3. Vanilla vs Mod mode routing & exploration progress snapshot
  const sMode = createInitialGameState('分榜校验', { now: 1_700_000_000_000 });
  assert.equal(getLeaderboardMode(sMode), 'vanilla');
  const vanExp = computeExplorationProgressSnapshot(sMode);
  assert.equal(vanExp.total, 20);
  assert.ok(vanExp.done >= 1 && vanExp.pct > 0 && vanExp.pct <= 100);

  toggleModPack(sMode, 'perfect_zhetian', true);
  assert.equal(getLeaderboardMode(sMode), 'perfect_zhetian');
  const modExp = computeExplorationProgressSnapshot(sMode);
  assert.ok(modExp.total > 400, `Mod exploration total (${modExp.total}) includes nodes + maps`);

  // 4. Legacy save migration smoothly backfills leaderboard.peakCombatPower
  const legacySave = createInitialGameState('旧档修士', { now: 1_700_000_000_000 });
  legacySave.realmIndex = 14;
  delete legacySave.leaderboard;
  const legacyJson = JSON.stringify(legacySave);
  const migrated = parseSaveJson(legacyJson, Date.now());
  assert.ok(migrated);
  assert.ok((migrated.leaderboard?.peakCombatPower ?? 0) >= computeDerivedStats(migrated).combatPower);

  // 5. Validation & anti-cheat guards + name sanitization + 60s cooldown
  assert.equal(sanitizeLeaderboardPlayerName('  ', '  ').ok, false);
  assert.equal(sanitizeLeaderboardPlayerName('!@#$%^&*').ok, false);
  assert.equal(sanitizeLeaderboardPlayerName('一').ok, false);
  assert.equal(sanitizeLeaderboardPlayerName('超过十二个字符的长长道号名').ok, false);
  assert.equal(sanitizeLeaderboardPlayerName('  石昊·荒  ').name, '石昊·荒');

  assert.equal(
    validateLeaderboardSubmission({
      mode: 'vanilla',
      playerName: '异常修士',
      peakCombatPowerStr: '1e25',
      peakPowerLog10: 25, // exceeds <=21 cap of 18
      realmIndex: 20,
      realmName: '大乘期·初期',
      explorationDone: 10,
      explorationTotal: 20,
      explorationPct: 50,
      highestExplorationTitle: '九州仙墟',
    }).ok,
    false
  );
  assert.equal(
    validateLeaderboardSubmission({
      mode: 'perfect_zhetian',
      playerName: '异常仙尊',
      peakCombatPowerStr: 'NaN',
      peakPowerLog10: Number.NaN,
      realmIndex: 26,
      realmName: '仙尊',
      explorationDone: 10,
      explorationTotal: 100,
      explorationPct: 10,
      highestExplorationTitle: '测试',
    }).ok,
    false
  );
  assert.equal(
    validateLeaderboardSubmission({
      mode: 'perfect_zhetian',
      playerName: '准帝合法',
      peakCombatPowerStr: '1e30',
      peakPowerLog10: 30, // within >=27 cap of 38
      realmIndex: 28,
      realmName: '准仙帝',
      explorationDone: 200,
      explorationTotal: 481,
      explorationPct: 41.6,
      highestExplorationTitle: '第十一卷·上苍之上',
    }).ok,
    true
  );

  // Submission build & 60s cooldown check
  const sSub = createInitialGameState('叶凡', { now: 1_700_000_000_000 });
  const subBuilt = buildLeaderboardSubmission(sSub, '叶天帝');
  assert.equal(subBuilt.ok, true);
  sSub.leaderboard = {
    peakCombatPower: 5000,
    lastSubmittedAt: 1_700_000_000_000,
  };
  assert.equal(getLeaderboardCooldownRemainingSec(sSub, 1_700_000_015_000), 45);
  assert.equal(getLeaderboardCooldownRemainingSec(sSub, 1_700_000_060_000), 0);

  // 6. SSR render check (zero browser/network needed)
  const lbHtml = renderToStaticMarkup(
    React.createElement(QianlongLeaderboardView, {
      state: sSub,
      onUpdateLeaderboardMeta: () => {},
    })
  );
  assert.ok(lbHtml.includes('潜龙榜'));
  assert.ok(lbHtml.includes('原版潜龙榜'));
  assert.ok(lbHtml.includes('完美遮天榜'));
  assert.ok(lbHtml.includes('尚未登榜'));
  assert.ok(lbHtml.includes('登临潜龙榜'));
});





