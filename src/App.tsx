/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChronicleView } from './components/ChronicleView';
import { CombatView } from './components/CombatView';
import { CultivationView } from './components/CultivationView';
import {
  DeveloperDiagnosticsView,
  SandboxActionType,
} from './components/DeveloperDiagnosticsView';
import { EquipmentInventoryView } from './components/EquipmentInventoryView';
import { ExplorationView } from './components/ExplorationView';
import {
  AuraPressureModal,
  BreakthroughModal,
  OfflineReportModal,
  PauseModal,
} from './components/Modals';
import { OverviewCharacterView } from './components/OverviewCharacterView';
import { ProgressionViews } from './components/ProgressionViews';
import { QianlongLeaderboardView } from './components/QianlongLeaderboardView';
import { RightSidebar } from './components/RightSidebar';
import { SkillsCraftingView } from './components/SkillsCraftingView';
import { TalentsView } from './components/TalentsView';
import { DaoTreeView } from './components/DaoTreeView';
import { TitleScreen } from './components/TitleScreen';
import { UpperRealmView } from './components/UpperRealmView';
import { NineHeavensView } from './components/NineHeavensView';
import { ExoticRealmView } from './components/ExoticRealmView';
import { BorderWarView } from './components/BorderWarView';
import { ImmortalDomainView } from './components/ImmortalDomainView';
import { SeaOfRealmsView } from './components/SeaOfRealmsView';
import { UltimateAncientLandView } from './components/UltimateAncientLandView';
import { AboveHeavensView } from './components/AboveHeavensView';
import { Volume12View } from './components/Volume12View';
import { canAutoSaveOverwriteV13State } from './game/volume13';
import { APP_VERSION_LABEL } from './game/version';
const Volume13Root = React.lazy(() => import('./components/volume13/Volume13Root'));
import { isV12C06MapId } from './game/data/volume12Content06FrozenData';
import {
  acceptV12C06Quest,
  completeV12C06ExplorationNode,
  claimV12C06Achievement,
  claimV12C06MemorialToken,
  claimV12C06PendingCopperCoffinDrops,
  claimV12LegacyAchievementBackfill,
  completeV12C06Quest,
  discoverV12C06HiddenNode,
  exchangeAndConsumeV12C06BeyondPill,
  exchangeV12C06TerminalEquipment,
  allocateV12C06TransactionIdentity,
  executeV12C06OriginRefinement,
  startV12C06ExplorationNode,
  startV12C06PurificationIdle,
  stopV12C06PurificationIdle,
  strengthenV12C06TerminalEquipment,
  submitV12C06PuzzleStageAnswer,
  travelToV12C06Map,
} from './game/systems/volume12Content06System';
import { VirtualGodRealmView } from './components/VirtualGodRealmView';
import { WorldMapView } from './components/WorldMapView';
import { XI_M17_MAP_ID } from './game/data/aboveHeavensSystemsData';
import { EXPLORATION_NODE_MAP, EXPLORATION_NODES, EXPLORATION_PUZZLES } from './game/data/explorationData';
import { MAPS, MONSTERS, NPCS } from './game/data/maps';
import { getRealmByIndex } from './game/data/realms';
import { HISTORICAL_CLUE_MAP, LEGEND_CHARACTER_MAP } from './game/data/worldLore';
import { formatCompactCn } from './game/format';
import { soundEngine } from './game/sound';
import { syncLeaderboardPeakCombatPower } from './game/systems/leaderboardSystem';
import {
  cloneStateForSandbox,
  migrateLegacySandboxBackupToSlotIfMatch,
  redeemCdkCode,
  restoreSlotSandboxBackup,
  saveSlotSandboxBackup,
} from './game/systems/cdkAndDiagnosticsSystem';
import {
  claimCharacterInheritance,
  claimCharacterVisitQuest,
  completeCharacterProjection,
  interactWithCharacter,
  startCharacterVisitQuest,
  syncAllWorldLore,
  toggleModPack,
} from './game/systems/characterAppearanceSystem';
import {
  applyCombatPreset,
  deleteCombatPreset,
  reorderSkillRule,
  saveCombatPreset,
  setActiveCombatStyle,
  updateAutoCombatStrategy,
  updateSkillRule,
} from './game/systems/combatBuildSystem';
import {
  interactNpcForExploration,
  investigateExplorationNode,
  isNodePrereqMet,
  revealPuzzleHint,
  startKunpengAgilityTrial,
  startTimedExploration,
  submitKunpengAgilityWave,
  submitPuzzleAttempt,
  tickExplorationTimers,
  triggerSecretRealmEncounter,
} from './game/systems/explorationSystem';
import {
  startCombatActivity,
  stopActivityIfLeavingCombatMap,
} from './game/systems/combatSystem';
import {
  importDaoTreePresetCode,
  refundDaoNode,
  renameDaoTreePreset,
  resetDaoTree,
  switchDaoTreePreset,
  unlockDaoNode,
} from './game/systems/daoTreeSystem';
import {
  advanceGame,
  GAME_SPEED_OPTIONS,
  startCraftingActivity,
  startCultivatingActivity,
  startGatheringActivity,
  startImmortalBranchTraining,
  stopActivity,
} from './game/systems/engine';
import {
  acceptHistoricalClue,
  AuraPressureEncounter,
  getAvailableVisibleClues,
  investigateAcceptedClueOnMap,
} from './game/systems/historicalClueSystem';
import {
  addItemToInventory,
  autoEquipBestGear,
  batchDismantleUnlockedEquipment,
  batchSellUnlockedEquipment,
  dismantleEquipmentItem,
  equipInventoryItem,
  sellInventoryItem,
  unequipSlot,
} from './game/systems/inventorySystem';
import { getDisplayMap, getModToggleLockStatus, getVisibleQuests, isModEnabled } from './game/systems/modSystem';
import { calculateAndApplyOfflineProgress } from './game/systems/offlineSystem';
import {
  acceptQuest,
  appendLog,
  buyFromNpcShop,
  buyFromSectShop,
  claimQuestReward,
  doSectContributionTask,
  interactNpcForQuest,
  joinSect,
  notifyQuestEvent,
  resolveQuestDestination,
  restAtSafeZone,
  setActivePet,
  syncUnlockedMaps,
} from './game/systems/questSystem';
import {
  allocateAttributePoint,
  attemptRealmBreakthrough,
  refineSpiritRoot,
  resolveItemAcquisition,
  toggleTechniqueEquip,
  upgradeTechniqueLevel,
  useConsumableItem,
} from './game/systems/realmSystem';
import {
  ActiveSlotSessionContext,
  createInitialGameState,
  createNewSaveInSlot,
  exportEncryptedSave,
  getSaveSlotIndex,
  GuardedSaveResult,
  guardedSaveGameToSlot,
  importEncryptedSave,
  importEncryptedSaveIntoSlot,
  initializeSaveSlotSystem,
  listSaveSlots,
  loadSaveSlot,
  performProtectedSlotResetTransaction,
  recoverSaveSlotBackupIntoEmptySlot,
  recoverSaveSlotFromBackup,
  ResetTransactionMode,
  SaveLoadStatus,
  SaveSlotId,
  SaveSlotInspectionEntry,
  setActiveSlotSession,
} from './game/systems/saveSystem';
import {
  decideAutoSaveLifecycle,
  decideUnloadLifecycleSave,
  decideVisibilityHiddenEntry,
} from './game/systems/appLifecycle';
import {
  executeInvestigateNodeTransaction,
  executeNpcExplorationTransaction,
  executeStartTimedExplorationTransaction,
  executeTalkQuestNpcTransaction,
  type GuardedStateActionOptions,
} from './game/systems/appActionTransaction';
import { computeDerivedStats } from './game/systems/statsSystem';
import {
  comprehendTalent,
  toggleTalentActive,
  unlockTalent,
} from './game/systems/talentsSystem';
import { advanceKunpengStage, syncTenFiendsProgress } from './game/systems/tenFiendsSystem';
import {
  challengeGeniusRival,
  challengeRealmRecordProjection,
  enterVirtualGodRealm,
  leaveRealmRecordProjection,
  purchaseVirtualGodShopItem,
  restVirtualGodSpirit,
  runKunpengStyleSynergyDrill,
  runVirtualGodTrial,
} from './game/systems/virtualGodRealmSystem';
import {
  advanceSkyHornAntTrial,
  challengeAcademyRanking,
  completeAcademyQuest,
  completeFactionCommission,
  enrollCelestialAcademy,
  enterUpperRealm,
  makeFactionDiplomaticChoice,
  purchaseAcademyShopItem,
  purchaseFactionShopItem,
  recordCaoYushengClue,
  runGeniusCompetitionEvent,
  selectAcademyMentor,
  syncUpperRealmProgress,
  triggerYuechanQingyiInteraction,
  visitAcademyZone,
} from './game/systems/upperRealmSystem';
import {
  advanceOriginalImperialCityStage,
  chooseRemnantStanceDialogue,
  enterNineHeavens,
  interactMengTianzhengGuidance,
  interactShiHaoBorderland,
  performRemnantClanAction,
  probeVolume5ExoticKing,
  purchaseImperialPassShopItem,
  qualifyForImperialPass,
  repairAncientFormation,
  runBorderlandCampaign,
  syncNineHeavensProgress,
  visitImperialPassZone,
} from './game/systems/nineHeavensSystem';
import {
  advanceExoticArtifactSecretStage,
  advanceImmortalKingReveal,
  advanceSkyAbyssStep,
  enterExoticRealmPrelude,
  exploreImperialArchiveOuter,
  exploreRoyalAncestralSite,
  observeImmortalKingImprint,
  purchaseExoticExchangeItem,
  reduceExoticAlert,
  runExoticDualRouteOperation,
  stabilizeSkyAbyssChannel,
  syncExoticRealmProgress,
  travelAcrossSkyAbyss,
} from './game/systems/exoticRealmSystem';
import {
  advanceSinProvinceEvent,
  advanceWarChapter,
  advanceWarLegendArc,
  confirmImmortalKingTrueIdentity,
  enterBorderWar,
  executeWarMission,
  performWarRecoveryAction,
  purchaseWarExchangeItem,
  repairWarFormation,
  respondToWarCrisis,
  runImmortalKingImprintTrial,
  syncBorderWarProgress,
} from './game/systems/borderWarSystem';
import {
  advanceImmortalArtifactStage,
  advanceImmortalChapter,
  advanceLongevityRoadStage,
  advanceVolume8HistoricalArchive,
  enterBurialGroundBranch,
  enterImmortalDomain,
  observeImmortalKingProjection,
  performImmortalFactionCommission,
  purchaseImmortalDomainShopItem,
  runImmortalDomainTrial,
  studyImmortalLaw,
  syncImmortalDomainProgress,
  unlockLongevityRoad,
  unlockOrToggleBurialImprint,
} from './game/systems/immortalDomainSystem';
import {
  advanceDarkResearchStage,
  purifyDarkErosion,
} from './game/systems/darkErosionSystem';
import { interactFragmentAnomaly } from './game/systems/worldLawAnomalySystem';
import {
  advanceSeaArchive,
  advanceSeaChapter,
  craftOrUpgradeVoyageBoat,
  enterSeaOfRealms,
  fastTravelStabilizedRoute,
  observeSeaSovereignBoundary,
  prepareAndEmbarkVoyage,
  purchaseSeaShopItem,
  repairGuidingPalace,
  repairVoyageBoat,
  runDamStormOuterEvent,
  runSeaTrial,
  syncSeaOfRealmsProgress,
} from './game/systems/seaVoyageSystem';
import {
  advanceCorpseEmperorReveal,
  advanceDarkOriginBranch,
  advanceQuasiArchive,
  advanceUltimateLandLayer,
  advanceVol10Chapter,
  advanceYuanshiUltimateStage,
  enterVolume10Prelude,
  executeDamCrossingStep,
  exploreDarkLandZone,
  investigateCorpseSite,
  observeAboveHeavensChannel,
  purchaseVol10ShopItem,
  repairDeepGuidingPalace,
  runVol10Trial,
  syncUltimateAncientLandProgress,
  travelBetweenDamSides,
  triggerImmortalEmperorEcho,
} from './game/systems/ultimateAncientLandSystem';
import {
  advanceV11SealStage,
  advanceXiAnomalyObservation,
  compareCh1HistoricalClues,
  discoverV11SourceNode,
  enterAboveHeavens,
  purchaseV11ShopItem,
  purifyV11Region,
  refineV11Source,
} from './game/systems/aboveHeavensSystem';
import { purifyV11Corruption } from './game/systems/v11CorruptionSystem';
import {
  attackAltarSourceNode,
  attemptV12R29InternalBreakthrough,
  advanceV12ResearchTrack,
  canTravelVolume12Map,
  checkGlobalSaveWriteAccess,
  ensureV12BadEndingAuthorityNormalized,
  enterVolume12,
  equipV12ResonanceInscription,
  executeV12C05WorldSeal,
  evaluateV12ShatterOriginReadiness,
  getEffectiveRealmDisplay,
  isV12EndingIrreversible,
  normalizeV12EndingType,
  reopenAltarBreakWindowWithSageResonance,
  resolveVolume12Ending,
  retreatAltarFinalBattle,
  triggerAltarFinalBattle,
  unequipV12ResonanceInscription,
  useV12PurificationPill,
} from './game/systems/volume12System';
import {
  claimPendingV12C03Rewards,
  executeV12CalmBreath,
} from './game/systems/volume12Content03System';
import { claimPendingV12C04Rewards } from './game/systems/volume12Content04System';
import {
  acceptV12C05SideQuest,
  claimV12C05SideQuestReward,
  submitV12C05PuzzleAttempt,
} from './game/systems/volume12Content05System';
import { executeV12EquipmentStrengthening } from './game/systems/volume12EquipmentStrengtheningSystem';
import {
  claimV12C05AttributeEntitlements,
  executeV12C05AttributeAllocation,
} from './game/systems/volume12PrimordialAttributeSystem';
import { equipTitle } from './game/systems/titlesSystem';
import type { EquipInventoryItemOptions } from './game/systems/inventorySystem';
import {
  GATED_MOD_VOLUME_TABS,
  GatedModVolumeTabId,
  isModVolumeMenuUnlocked,
} from './game/systems/volumeVisibilitySystem';
import {
  AutoCombatStrategy,
  AutoSettings,
  BaseAttributes,
  BorderlandTacticId,
  BurialImprintId,
  CombatStyleId,
  DarkOriginBranchId,
  DarkPurifyMethod,
  ElementType,
  EquipmentSlot,
  ExoticApproachMode,
  GameSpeed,
  GameState,
  ImmortalFactionId,
  ImmortalLawId,
  ItemRarity,
  ModPackId,
  OfflineReport,
  RemnantClanActionId,
  SeaFragmentId,
  SeaVoyagePrepOptions,
  SkillId,
  SkillRuleEntry,
  V11PurifyMethodId,
  V11SourceRefinementId,
  WarTacticalApproach,
} from './game/types';

type NavTab =
  | 'home'
  | 'map'
  | 'leaderboard'
  | 'exploration'
  | 'virtualGodRealm'
  | 'upperRealm'
  | 'nineHeavens'
  | 'exoticRealm'
  | 'borderWar'
  | 'immortalDomain'
  | 'seaOfRealms'
  | 'ultimateAncientLand'
  | 'aboveHeavens'
  | 'volume12'
  | 'volume13'
  | 'combat'
  | 'cultivation'
  | 'talents'
  | 'daoTree'
  | 'chronicle'
  | 'skills'
  | 'crafting'
  | 'equipment'
  | 'inventory'
  | 'techniques'
  | 'quests'
  | 'sect'
  | 'codex'
  | 'settings'
  | 'dev';

const MOD_ONLY_TABS: ReadonlySet<NavTab> = new Set<NavTab>([
  'chronicle',
  'exploration',
  'virtualGodRealm',
  'upperRealm',
  'nineHeavens',
  'exoticRealm',
  'borderWar',
  'immortalDomain',
  'seaOfRealms',
  'ultimateAncientLand',
  'aboveHeavens',
  'volume12',
  'volume13',
]);

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string }[] = [
  { id: 'home', label: '角色总览', shortLabel: '角色' },
  { id: 'map', label: '世界地图', shortLabel: '地图' },
  { id: 'leaderboard', label: '潜龙榜', shortLabel: '潜龙' },
  { id: 'exploration', label: '古迹探索', shortLabel: '探索' },
  { id: 'virtualGodRealm', label: '虚神界', shortLabel: '虚神' },
  { id: 'upperRealm', label: '三千道州', shortLabel: '道州' },
  { id: 'nineHeavens', label: '九天帝关', shortLabel: '帝关' },
  { id: 'exoticRealm', label: '异域王族', shortLabel: '异域' },
  { id: 'borderWar', label: '边荒战局', shortLabel: '战局' },
  { id: 'immortalDomain', label: '仙域葬土', shortLabel: '仙域' },
  { id: 'seaOfRealms', label: '界海沉浮', shortLabel: '界海' },
  { id: 'ultimateAncientLand', label: '终极古地', shortLabel: '古地' },
  { id: 'aboveHeavens', label: '上苍之上', shortLabel: '上苍' },
  { id: 'volume12', label: '诡异高原', shortLabel: '高原' },
  { id: 'volume13', label: '超脱诸世', shortLabel: '超脱' },
  { id: 'combat', label: '挂机战斗', shortLabel: '战斗' },
  { id: 'cultivation', label: '境界修炼', shortLabel: '修炼' },
  { id: 'talents', label: '天赋神通', shortLabel: '神通' },
  { id: 'daoTree', label: '仙途道树', shortLabel: '道树' },
  { id: 'chronicle', label: '古史人物', shortLabel: '古史' },
  { id: 'skills', label: '生活采集', shortLabel: '采集' },
  { id: 'crafting', label: '工坊制作', shortLabel: '制作' },
  { id: 'equipment', label: '角色装备', shortLabel: '装备' },
  { id: 'inventory', label: '行囊仓库', shortLabel: '仓库' },
  { id: 'techniques', label: '武学功法', shortLabel: '功法' },
  { id: 'quests', label: '江湖任务', shortLabel: '任务' },
  { id: 'sect', label: '宗门势力', shortLabel: '宗门' },
  { id: 'codex', label: '灵兽图鉴', shortLabel: '图鉴' },
  { id: 'settings', label: '系统设置', shortLabel: '设置' },
  { id: 'dev', label: '开发诊断', shortLabel: '诊断' },
];

type ShellScreen = 'title' | 'playing' | 'paused';

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const initSystem = useMemo(() => {
    const res = initializeSaveSlotSystem(Date.now());
    const slot1 = res.slots.find((s) => s.slotId === 'slot_1');
    if (res.migratedFromLegacy && res.legacyMigrationStatus === 'completed_migrated' && slot1?.inspection.state) {
      migrateLegacySandboxBackupToSlotIfMatch('slot_1', slot1.inspection.state.saveId);
    }
    return res;
  }, []);

  const slot1Entry = initSystem.slots.find((s) => s.slotId === 'slot_1') ?? initSystem.slots[0];
  const slot1Inspection = slot1Entry.inspection;
  const slot1IsAbnormal =
    slot1Inspection.status === 'CORRUPTED' ||
    slot1Inspection.status === 'DECRYPT_FAILED' ||
    slot1Inspection.status === 'UNSUPPORTED_VERSION' ||
    slot1Inspection.status === 'MIGRATION_FAILED' ||
    slot1Inspection.status === 'RECOVERY_REQUIRED' ||
    slot1Inspection.status === 'TERMINAL_LOCKED_WITH_STATE' ||
    slot1Inspection.status === 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE' ||
    slot1Inspection.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE';

  const autostartPlaying = autostart && !slot1IsAbnormal;

  const [initialBootstrapState] = useState<GameState>(() => {
    if (autostartPlaying && slot1Inspection.status === 'VALID' && slot1Inspection.state) {
      return structuredClone(slot1Inspection.state);
    }
    if (slot1Inspection.status === 'VALID' && slot1Inspection.state) {
      return structuredClone(slot1Inspection.state);
    }
    return createInitialGameState('无名少侠', { now: Date.now() });
  });

  const initialActiveSlot: SaveSlotId | null = autostartPlaying ? 'slot_1' : null;
  const initialStatus: SaveLoadStatus = autostartPlaying
    ? slot1Inspection.status === 'VALID'
      ? 'VALID'
      : 'NEW_INITIALIZED'
    : 'NOT_CHECKED';

  const [slotEntries, setSlotEntries] = useState<SaveSlotInspectionEntry[]>(() => initSystem.slots);
  const [selectedSlotId, setSelectedSlotId] = useState<SaveSlotId>(
    () => (autostart ? 'slot_1' : (initSystem.lastActiveSlotId ?? 'slot_1'))
  );

  const [activeSlotId, setActiveSlotId] = useState<SaveSlotId | null>(initialActiveSlot);
  const activeSlotIdRef = useRef<SaveSlotId | null>(initialActiveSlot);
  activeSlotIdRef.current = activeSlotId;

  const sessionEpochRef = useRef<number>(initialActiveSlot ? 1 : 0);

  const [saveLoadStatus, setSaveLoadStatus] = useState<SaveLoadStatus>(initialStatus);
  const saveLoadStatusRef = useRef<SaveLoadStatus>(initialStatus);
  saveLoadStatusRef.current = saveLoadStatus;

  const [expectedSaveId, setExpectedSaveId] = useState<string | null>(() => {
    if (!autostartPlaying) return null;
    if (slot1Inspection.status === 'VALID' && slot1Inspection.state) {
      return slot1Inspection.state.saveId;
    }
    return initialBootstrapState.saveId;
  });
  const expectedSaveIdRef = useRef<string | null>(expectedSaveId);
  expectedSaveIdRef.current = expectedSaveId;

  useEffect(() => {
    if (initialActiveSlot && expectedSaveId) {
      setActiveSlotSession({
        slotId: initialActiveSlot,
        expectedSaveId,
        sessionEpoch: sessionEpochRef.current,
      });
    } else {
      setActiveSlotSession(null);
    }
  }, []);

  const [shellState, setShellState] = useState<ShellScreen>(
    autostartPlaying ? 'playing' : 'title'
  );
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [preferredSkillId, setPreferredSkillId] = useState<SkillId | null>(null);
  const [preferredNpcId, setPreferredNpcId] = useState<string | null>(null);
  const [pendingV12EndingConfirm, setPendingV12EndingConfirm] = useState<'shatter_origin' | null>(
    null
  );
  const [preferredExplorationMapId, setPreferredExplorationMapId] = useState<string | undefined>(
    undefined
  );
  const [preferredChronicleSubTab, setPreferredChronicleSubTab] = useState<
    'codex' | 'eras' | 'clues'
  >('codex');
  const [isSandboxMode, setIsSandboxMode] = useState(false);
  const isSandboxRef = useRef(false);
  isSandboxRef.current = isSandboxMode;
  const sandboxOriginSaveIdRef = useRef<string | null>(null);
  const sandboxOriginSlotIdRef = useRef<SaveSlotId | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileLogOpen, setMobileLogOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(null);
  const [auraPressure, setAuraPressure] = useState<AuraPressureEncounter | null>(null);
  const [breakthroughInfo, setBreakthroughInfo] = useState<{
    realmName: string;
    awakenedImmortal: boolean;
  } | null>(null);

  const [gameState, setGameState] = useState<GameState>(initialBootstrapState);

  const pendingOfflineSecRef = useRef<number>(
    autostartPlaying && slot1Inspection.status === 'VALID' ? slot1Inspection.elapsedSec : 0
  );
  const pendingOfflineWindowStartRef = useRef<number | null>(
    autostartPlaying && slot1Inspection.status === 'VALID' && slot1Inspection.state
      ? slot1Inspection.state.lastSavedAt
      : null
  );
  const lastConfirmedSaveRef = useRef<{
    slotId: SaveSlotId;
    saveId: string;
    lastSavedAt: number;
  } | null>(
    autostartPlaying && slot1Inspection.status === 'VALID' && slot1Inspection.state
      ? {
          slotId: 'slot_1',
          saveId: slot1Inspection.state.saveId,
          lastSavedAt: slot1Inspection.state.lastSavedAt,
        }
      : null
  );
  const resetInFlightRef = useRef<boolean>(false);
  const lastSaveWarnAtRef = useRef<number>(0);
  const hiddenAtRef = useRef<number | null>(null);
  const mainLoopLastTimeRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);
  const [terminalPersistStatus, setTerminalPersistStatus] = useState<{
    slotId: SaveSlotId | null;
    saveId: string;
    persisted: boolean;
    errorReason?: string;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  const refreshSlotsSnapshot = useCallback(() => {
    setSlotEntries(listSaveSlots(Date.now()));
  }, []);

  const persistIfFormal = useCallback(
    (
      st: GameState,
      options?: {
        syncReactState?: boolean;
        capturedSession?: ActiveSlotSessionContext | null;
        now?: number;
      }
    ): GuardedSaveResult => {
      if (resetInFlightRef.current) {
        return {
          ok: false,
          reason: 'guard_blocked_reset_transaction_in_progress',
          blockedByGuard: true,
        };
      }
      if (!canAutoSaveOverwriteV13State(st.volume13).allowed) {
        return {
          ok: false,
          reason: 'guard_blocked_v13_commit_unknown',
          blockedByGuard: true,
        };
      }
      const targetSlotId = options?.capturedSession?.slotId ?? activeSlotIdRef.current;
      if (!targetSlotId) {
        return {
          ok: false,
          reason: 'guard_blocked_no_active_slot',
          blockedByGuard: true,
        };
      }
      const currentEpoch = sessionEpochRef.current;
      if (options?.capturedSession) {
        if (
          options.capturedSession.slotId !== activeSlotIdRef.current ||
          options.capturedSession.sessionEpoch !== currentEpoch ||
          options.capturedSession.expectedSaveId !== expectedSaveIdRef.current ||
          st.saveId !== options.capturedSession.expectedSaveId
        ) {
          return {
            ok: false,
            reason: 'guard_blocked_stale_slot_session',
            blockedByGuard: true,
          };
        }
      }

      const sessionToCheck: ActiveSlotSessionContext = options?.capturedSession ?? {
        slotId: targetSlotId,
        expectedSaveId: expectedSaveIdRef.current ?? '',
        sessionEpoch: currentEpoch,
      };
      const writeNow = options?.now ?? Date.now();

      const res = guardedSaveGameToSlot(targetSlotId, st, {
        loadStatus: saveLoadStatusRef.current,
        gameStateInitialized: true,
        isSandboxMode: isSandboxRef.current,
        expectedSaveId: expectedSaveIdRef.current,
        allowSaveIdChange: false,
        slotId: targetSlotId,
        capturedSession: sessionToCheck,
        enforceActiveSession: true,
        now: writeNow,
      });
      if (res.ok) {
        const postAuth = ensureV12BadEndingAuthorityNormalized(structuredClone(st), writeNow);
        if (
          activeSlotIdRef.current === targetSlotId &&
          sessionEpochRef.current === currentEpoch &&
          expectedSaveIdRef.current === st.saveId
        ) {
          lastConfirmedSaveRef.current = {
            slotId: targetSlotId,
            saveId: st.saveId,
            lastSavedAt: res.updatedLastSavedAt,
          };
          if (postAuth.lockedByBadEnding) {
            saveLoadStatusRef.current = 'TERMINAL_LOCKED_WITH_STATE';
            setSaveLoadStatus('TERMINAL_LOCKED_WITH_STATE');
            setTerminalPersistStatus({
              slotId: targetSlotId,
              saveId: st.saveId,
              persisted: true,
            });
          } else if (options?.syncReactState !== false) {
            if (latestStateRef.current.saveId === st.saveId) {
              latestStateRef.current = {
                ...latestStateRef.current,
                lastSavedAt: res.updatedLastSavedAt,
              };
            }
            setGameState((prev) =>
              prev.saveId === st.saveId && prev.lastSavedAt < res.updatedLastSavedAt
                ? { ...prev, lastSavedAt: res.updatedLastSavedAt }
                : prev
            );
            if (saveLoadStatusRef.current === 'NEW_INITIALIZED') {
              saveLoadStatusRef.current = 'VALID';
              setSaveLoadStatus('VALID');
            }
          }
        }
      } else if (!res.blockedByGuard && options?.syncReactState !== false) {
        if (writeNow - lastSaveWarnAtRef.current >= 30_000) {
          lastSaveWarnAtRef.current = writeNow;
          showToast('本地存档写入失败（可能浏览器空间不足或处于无痕模式），请及时导出加密存档备份。');
        }
      }
      return res;
    },
    [showToast]
  );

  // Sync body dataset state for accessibility & verification
  useEffect(() => {
    document.body.dataset.state = shellState;
  }, [shellState]);

  // Sync sound engine setting
  useEffect(() => {
    soundEngine.setEnabled(gameState.settings.soundEnabled);
  }, [gameState.settings.soundEnabled]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Auto-save ref kept synchronized across all state transitions
  const latestStateRef = useRef(gameState);
  latestStateRef.current = gameState;

  // R2-02 (R1-ISSUE-03) + 3A4-1 Two-Stage Global Read-Only Gate:
  // Stage A checks committed/authoritative read-only status BEFORE mutation;
  // Stage B commits first-time online-100 terminal transitions and forces persistence.
  const applyStateAction = useCallback(
    (fn: (draft: GameState) => boolean | void, options?: GuardedStateActionOptions): boolean => {
      const actionNow = Date.now();
      const preGate = checkGlobalSaveWriteAccess(
        latestStateRef.current,
        actionNow,
        options?.operationLabel ?? '修改游戏进度'
      );
      if (!preGate.allowed) {
        const reason = preGate.reason ?? '当前存档已进入全局只读状态，禁止修改进度。';
        options?.onBlocked?.(reason);
        showToast(reason);
        return false;
      }

      const next = structuredClone(latestStateRef.current);
      if (
        lastConfirmedSaveRef.current &&
        lastConfirmedSaveRef.current.slotId === activeSlotIdRef.current &&
        lastConfirmedSaveRef.current.saveId === next.saveId &&
        lastConfirmedSaveRef.current.lastSavedAt > next.lastSavedAt
      ) {
        next.lastSavedAt = lastConfirmedSaveRef.current.lastSavedAt;
      }
      const resFlag = fn(next);

      const postAuth = ensureV12BadEndingAuthorityNormalized(next, actionNow);
      if (postAuth.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE') {
        latestStateRef.current = next;
        setGameState(next);
        showToast(
          postAuth.isolationReason ?? '第十二卷终局证据冲突或不可验证，已进入只读隔离态。'
        );
        return false;
      }

      if (postAuth.lockedByBadEnding) {
        syncLeaderboardPeakCombatPower(next, actionNow);
        const saveRes = persistIfFormal(next, { syncReactState: false, now: actionNow });
        if (saveRes.ok) {
          next.lastSavedAt = saveRes.updatedLastSavedAt;
          saveLoadStatusRef.current = 'TERMINAL_LOCKED_WITH_STATE';
          setSaveLoadStatus('TERMINAL_LOCKED_WITH_STATE');
          setTerminalPersistStatus({
            slotId: activeSlotIdRef.current,
            saveId: next.saveId,
            persisted: true,
          });
          if (saveRes.fallbackUsed === 'primary') {
            showToast('终局锁键写入受阻，已通过主存档保护协议回退落盘完整不可逆坏结局终局态。');
          }
        } else {
          setTerminalPersistStatus({
            slotId: activeSlotIdRef.current,
            saveId: next.saveId,
            persisted: false,
            errorReason: saveRes.reason,
          });
          showToast(
            `已触发【侵蚀堕化】全局只读终局态，但本地存档持久化失败（${saveRes.reason ?? '未知错误'}），请立即重试或紧急导出备份！`
          );
        }
        latestStateRef.current = next;
        setGameState(next);
        refreshSlotsSnapshot();
        return true;
      }

      if (resFlag === false) return false;
      syncLeaderboardPeakCombatPower(next, actionNow);
      if (options?.persist) {
        const saveRes = persistIfFormal(next, { syncReactState: false, now: actionNow });
        if (saveRes.ok) {
          next.lastSavedAt = saveRes.updatedLastSavedAt;
          if (saveLoadStatusRef.current === 'NEW_INITIALIZED') {
            saveLoadStatusRef.current = 'VALID';
            setSaveLoadStatus('VALID');
          }
        }
      }
      latestStateRef.current = next;
      setGameState(next);
      return true;
    },
    [persistIfFormal, refreshSlotsSnapshot, showToast]
  );

  // Helper to apply mutation cleanly to GameState without impure React updaters
  const mutateGame = useCallback(
    (fn: (draft: GameState) => void) => {
      applyStateAction((draft) => {
        fn(draft);
      });
    },
    [applyStateAction]
  );

  // Process pending offline progress upon entering 'playing' (side-effect free updater; strict single-settle per active slot)
  useEffect(() => {
    if (
      shellState === 'playing' &&
      activeSlotId &&
      expectedSaveId &&
      pendingOfflineSecRef.current >= 10
    ) {
      const capturedSession: ActiveSlotSessionContext = {
        slotId: activeSlotId,
        expectedSaveId,
        sessionEpoch: sessionEpochRef.current,
      };
      const elapsed = pendingOfflineSecRef.current;
      const capturedWindowStart = pendingOfflineWindowStartRef.current;
      pendingOfflineSecRef.current = 0;
      pendingOfflineWindowStartRef.current = null;
      const offlineNow = Date.now();
      if (!checkGlobalSaveWriteAccess(latestStateRef.current, offlineNow, '离线收益结算').allowed) {
        mainLoopLastTimeRef.current = performance.now();
        return;
      }
      const next = structuredClone(latestStateRef.current);
      if (next.saveId !== capturedSession.expectedSaveId) return;
      const windowStartAt =
        typeof capturedWindowStart === 'number' && Number.isFinite(capturedWindowStart) && capturedWindowStart >= 0
          ? capturedWindowStart
          : next.lastSavedAt;
      const report = calculateAndApplyOfflineProgress(next, elapsed, {
        now: offlineNow,
        windowStartAt,
      });
      mainLoopLastTimeRef.current = performance.now();
      if (!report) {
        return;
      }
      const saveRes = persistIfFormal(next, {
        syncReactState: false,
        capturedSession,
        now: offlineNow,
      });
      mainLoopLastTimeRef.current = performance.now();
      if (
        activeSlotIdRef.current !== capturedSession.slotId ||
        sessionEpochRef.current !== capturedSession.sessionEpoch
      ) {
        return;
      }
      const committed = saveRes.ok
        ? { ...next, lastSavedAt: saveRes.updatedLastSavedAt }
        : next;
      latestStateRef.current = committed;
      setGameState(committed);
      if (saveRes.ok && saveLoadStatusRef.current === 'NEW_INITIALIZED') {
        saveLoadStatusRef.current = 'VALID';
        setSaveLoadStatus('VALID');
      }
      setOfflineReport(report);
    }
  }, [shellState, activeSlotId, expectedSaveId, persistIfFormal]);

  // Main simulation tick (10Hz = 100ms clamped step), executed cleanly without updater side effects
  useEffect(() => {
    if (shellState !== 'playing' || !activeSlotId) return;

    const capturedSlotId = activeSlotId;
    const capturedEpoch = sessionEpochRef.current;
    mainLoopLastTimeRef.current = performance.now();
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) {
        return;
      }
      if (
        resetInFlightRef.current ||
        activeSlotIdRef.current !== capturedSlotId ||
        sessionEpochRef.current !== capturedEpoch
      ) {
        return;
      }
      const frameWallNow = Date.now();
      if (!checkGlobalSaveWriteAccess(latestStateRef.current, frameWallNow, '自动修行循环').allowed) {
        return;
      }
      const perfNow = performance.now();
      const dt = Math.min(Math.max(0, (perfNow - mainLoopLastTimeRef.current) / 1000), 0.5);
      mainLoopLastTimeRef.current = perfNow;

      const next = structuredClone(latestStateRef.current);
      if (
        lastConfirmedSaveRef.current &&
        lastConfirmedSaveRef.current.slotId === capturedSlotId &&
        lastConfirmedSaveRef.current.saveId === next.saveId &&
        lastConfirmedSaveRef.current.lastSavedAt > next.lastSavedAt
      ) {
        next.lastSavedAt = lastConfirmedSaveRef.current.lastSavedAt;
      }
      const speed = next.settings.gameSpeed ?? 1;
      const ev = advanceGame(next, dt, { now: frameWallNow, speedMultiplier: speed });
      if (ev.killed) soundEngine.playKill();
      else if (ev.playerHit) soundEngine.playHit();
      else if (ev.crafted) soundEngine.playCraft();
      else if (ev.gathered) soundEngine.playGather();

      const postAuth = ensureV12BadEndingAuthorityNormalized(next, frameWallNow);
      if (ev.terminalTriggered || postAuth.lockedByBadEnding) {
        const saveRes = persistIfFormal(next, { syncReactState: false, now: frameWallNow });
        if (saveRes.ok) {
          next.lastSavedAt = saveRes.updatedLastSavedAt;
          saveLoadStatusRef.current = 'TERMINAL_LOCKED_WITH_STATE';
          setSaveLoadStatus('TERMINAL_LOCKED_WITH_STATE');
          setTerminalPersistStatus({
            slotId: capturedSlotId,
            saveId: next.saveId,
            persisted: true,
          });
        } else {
          setTerminalPersistStatus({
            slotId: capturedSlotId,
            saveId: next.saveId,
            persisted: false,
            errorReason: saveRes.reason,
          });
          showToast(
            `在线侵蚀达 100 触发不可逆坏结局，但终局持久化失败（${saveRes.reason ?? '未知错误'}），已冻结进度，请重试保存或导出存档！`
          );
        }
        latestStateRef.current = next;
        setGameState(next);
        refreshSlotsSnapshot();
        return;
      }

      if (postAuth.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE') {
        latestStateRef.current = next;
        setGameState(next);
        refreshSlotsSnapshot();
        return;
      }

      latestStateRef.current = next;
      setGameState(next);
    }, 100);

    return () => window.clearInterval(timer);
  }, [shellState, activeSlotId, persistIfFormal, refreshSlotsSnapshot, showToast]);

  // Auto-save every 10 seconds, on page hide, and settle background tab offline progress on return (strictly bound to captured slot session)
  useEffect(() => {
    if (shellState !== 'playing' || !activeSlotId || !expectedSaveId) return;
    const capturedSession: ActiveSlotSessionContext = {
      slotId: activeSlotId,
      expectedSaveId,
      sessionEpoch: sessionEpochRef.current,
    };

    const saveInterval = window.setInterval(() => {
      const saveNow = Date.now();
      const decision = decideAutoSaveLifecycle({
        documentHidden: typeof document !== 'undefined' ? document.hidden : false,
        hiddenAt: hiddenAtRef.current,
        now: saveNow,
      });
      if (!decision.shouldPersist || decision.persistNow === null) {
        return;
      }
      persistIfFormal(latestStateRef.current, {
        syncReactState: true,
        capturedSession,
        now: decision.persistNow,
      });
    }, 10000);

    const handleUnloadPersist = () => {
      if (
        activeSlotIdRef.current !== capturedSession.slotId ||
        sessionEpochRef.current !== capturedSession.sessionEpoch
      ) {
        return;
      }
      const unloadNow = Date.now();
      const confirmedAt =
        lastConfirmedSaveRef.current &&
        lastConfirmedSaveRef.current.slotId === capturedSession.slotId &&
        lastConfirmedSaveRef.current.saveId === capturedSession.expectedSaveId
          ? lastConfirmedSaveRef.current.lastSavedAt
          : null;
      const decision = decideUnloadLifecycleSave({
        documentHidden: typeof document !== 'undefined' ? document.hidden : false,
        hiddenAt: hiddenAtRef.current,
        unloadNow,
        stateLastSavedAt: latestStateRef.current.lastSavedAt,
        confirmedLastSavedAt: confirmedAt,
      });
      if (!decision.shouldPersist || decision.persistNow === null) {
        return;
      }
      persistIfFormal(latestStateRef.current, {
        syncReactState: false,
        capturedSession,
        now: decision.persistNow,
      });
    };

    const onBeforeUnload = () => {
      handleUnloadPersist();
    };

    const onPageHide = () => {
      handleUnloadPersist();
    };

    const onVisibilityChange = () => {
      if (
        activeSlotIdRef.current !== capturedSession.slotId ||
        sessionEpochRef.current !== capturedSession.sessionEpoch
      ) {
        return;
      }
      const visNow = Date.now();
      if (document.hidden) {
        const confirmedAt =
          lastConfirmedSaveRef.current &&
          lastConfirmedSaveRef.current.slotId === capturedSession.slotId &&
          lastConfirmedSaveRef.current.saveId === capturedSession.expectedSaveId
            ? lastConfirmedSaveRef.current.lastSavedAt
            : null;
        const entry = decideVisibilityHiddenEntry({
          existingHiddenAt: hiddenAtRef.current,
          visNow,
          stateLastSavedAt: latestStateRef.current.lastSavedAt,
          confirmedLastSavedAt: confirmedAt,
        });
        hiddenAtRef.current = entry.nextHiddenAt;
        mainLoopLastTimeRef.current = performance.now();
        if (entry.persistDecision.shouldPersist && entry.persistDecision.persistNow !== null) {
          persistIfFormal(latestStateRef.current, {
            syncReactState: true,
            capturedSession,
            now: entry.persistDecision.persistNow,
          });
        }
      } else {
        const hiddenAt = hiddenAtRef.current;
        hiddenAtRef.current = null;
        mainLoopLastTimeRef.current = performance.now();
        if (hiddenAt !== null) {
          const elapsedSec = Math.max(0, Math.floor((visNow - hiddenAt) / 1000));
          if (elapsedSec >= 10) {
            if (!checkGlobalSaveWriteAccess(latestStateRef.current, visNow, '切回离线结算').allowed) {
              return;
            }
            const next = structuredClone(latestStateRef.current);
            if (next.saveId !== capturedSession.expectedSaveId) return;
            const report = calculateAndApplyOfflineProgress(next, elapsedSec, {
              now: visNow,
              windowStartAt: hiddenAt,
            });
            mainLoopLastTimeRef.current = performance.now();
            if (!report) {
              return;
            }
            const saveRes = persistIfFormal(next, {
              syncReactState: false,
              capturedSession,
              now: visNow,
            });
            mainLoopLastTimeRef.current = performance.now();
            if (
              activeSlotIdRef.current !== capturedSession.slotId ||
              sessionEpochRef.current !== capturedSession.sessionEpoch
            ) {
              return;
            }
            const committed = saveRes.ok
              ? { ...next, lastSavedAt: saveRes.updatedLastSavedAt }
              : next;
            latestStateRef.current = committed;
            setGameState(committed);
            setOfflineReport(report);
          }
        }
      }
    };

    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(saveInterval);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [shellState, activeSlotId, expectedSaveId, persistIfFormal]);

  // Keyboard shortcuts: Esc Pause/Resume, M Mute toggle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (isInput) return;

      if (e.key === 'Escape' && shellState !== 'title') {
        e.preventDefault();
        setShellState((s) => (s === 'playing' ? 'paused' : 'playing'));
      } else if ((e.key === 'm' || e.key === 'M') && shellState === 'playing') {
        e.preventDefault();
        mutateGame((d) => {
          d.settings.soundEnabled = !d.settings.soundEnabled;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shellState, mutateGame]);

  const stats = useMemo(() => computeDerivedStats(gameState), [gameState]);
  const currentRealm = getRealmByIndex(gameState.realmIndex);
  const effectiveRealm = useMemo(() => getEffectiveRealmDisplay(gameState), [gameState]);

  useEffect(() => {
    if (
      GATED_MOD_VOLUME_TABS.has(activeTab as GatedModVolumeTabId) &&
      !isModVolumeMenuUnlocked(gameState, activeTab as GatedModVolumeTabId)
    ) {
      setActiveTab('home');
    }
  }, [activeTab, gameState]);

  const activateSlotSession = useCallback(
    (slotId: SaveSlotId, state: GameState, status: SaveLoadStatus, elapsedSec: number) => {
      const nextEpoch = sessionEpochRef.current + 1;
      sessionEpochRef.current = nextEpoch;
      activeSlotIdRef.current = slotId;
      setActiveSlotId(slotId);
      setSelectedSlotId(slotId);
      saveLoadStatusRef.current = status;
      setSaveLoadStatus(status);
      expectedSaveIdRef.current = state.saveId;
      setExpectedSaveId(state.saveId);
      lastConfirmedSaveRef.current =
        status === 'VALID' || status === 'TERMINAL_LOCKED_WITH_STATE'
          ? { slotId, saveId: state.saveId, lastSavedAt: state.lastSavedAt }
          : null;
      isSandboxRef.current = false;
      setIsSandboxMode(false);
      sandboxOriginSaveIdRef.current = null;
      sandboxOriginSlotIdRef.current = null;
      pendingOfflineSecRef.current = status === 'TERMINAL_LOCKED_WITH_STATE' ? 0 : elapsedSec;
      pendingOfflineWindowStartRef.current =
        status === 'TERMINAL_LOCKED_WITH_STATE' ? null : state.lastSavedAt;
      hiddenAtRef.current = null;
      mainLoopLastTimeRef.current = performance.now();
      setOfflineReport(null);
      setBreakthroughInfo(null);
      setAuraPressure(null);
      if (status !== 'TERMINAL_LOCKED_WITH_STATE') {
        setTerminalPersistStatus(null);
      }
      setActiveSlotSession({
        slotId,
        expectedSaveId: state.saveId,
        sessionEpoch: nextEpoch,
      });
      latestStateRef.current = state;
      setGameState(state);
    },
    []
  );

  const deactivateSlotSession = useCallback(() => {
    sessionEpochRef.current += 1;
    setActiveSlotSession(null);
    activeSlotIdRef.current = null;
    setActiveSlotId(null);
    saveLoadStatusRef.current = 'NOT_CHECKED';
    setSaveLoadStatus('NOT_CHECKED');
    expectedSaveIdRef.current = null;
    setExpectedSaveId(null);
    lastConfirmedSaveRef.current = null;
    pendingOfflineSecRef.current = 0;
    pendingOfflineWindowStartRef.current = null;
    hiddenAtRef.current = null;
    mainLoopLastTimeRef.current = performance.now();
    setOfflineReport(null);
    setBreakthroughInfo(null);
    setAuraPressure(null);
    setTerminalPersistStatus(null);
  }, []);

  // Title Screen handlers (Slot-scoped Protect-Before-Replace & Read-Only Load)
  const executeProtectedSlotReset = useCallback(
    (
      slotId: SaveSlotId,
      name: string,
      mode: ResetTransactionMode,
      targetScreen: ShellScreen = 'playing'
    ): { ok: boolean; message?: string } => {
      if (resetInFlightRef.current) {
        const msg = '正在处理重开/重置事务，请勿重复操作。';
        showToast(msg);
        return { ok: false, message: msg };
      }
      resetInFlightRef.current = true;
      try {
        const txNow = Date.now();
        const txRes =
          mode === 'start_new'
            ? createNewSaveInSlot(slotId, { playerName: name, now: txNow })
            : performProtectedSlotResetTransaction(slotId, {
                newPlayerName: name,
                mode,
                now: txNow,
              });
        if (!txRes.ok) {
          const msg = `重开/建档失败（原存档已受保护未丢失）：${txRes.reason}`;
          showToast(msg);
          refreshSlotsSnapshot();
          return { ok: false, message: msg };
        }
        refreshSlotsSnapshot();
        if (targetScreen === 'playing') {
          activateSlotSession(slotId, txRes.state, 'VALID', 0);
          setActiveTab('home');
        } else {
          deactivateSlotSession();
          setSelectedSlotId(slotId);
        }
        setShellState(targetScreen);
        soundEngine.playClick();
        return { ok: true };
      } finally {
        resetInFlightRef.current = false;
      }
    },
    [activateSlotSession, deactivateSlotSession, refreshSlotsSnapshot, showToast]
  );

  const handleCreateNewSlot = (slotId: SaveSlotId, name: string) =>
    executeProtectedSlotReset(slotId, name, 'start_new', 'playing');

  const handleContinueSlot = (slotId: SaveSlotId): { ok: boolean; message?: string } => {
    if (resetInFlightRef.current) {
      return { ok: false, message: '正在处理存档事务，请稍候重试。' };
    }
    const loaded = loadSaveSlot(slotId, Date.now());
    if (!loaded.ok) {
      refreshSlotsSnapshot();
      showToast(loaded.reason);
      return { ok: false, message: loaded.reason };
    }
    if (loaded.kind === 'TERMINAL_LOCKED_WITH_STATE') {
      activateSlotSession(slotId, loaded.state, 'TERMINAL_LOCKED_WITH_STATE', 0);
      setTerminalPersistStatus({
        slotId,
        saveId: loaded.state.saveId,
        persisted: loaded.terminalPersisted,
      });
      setActiveTab('home');
      setShellState('playing');
      showToast('已进入第十二卷坏结局全局只读浏览模式：仅支持查看与导出，不可推进进度。');
      soundEngine.playClick();
      return { ok: true };
    }
    activateSlotSession(slotId, loaded.state, 'VALID', loaded.elapsedSec);
    setActiveTab('home');
    setShellState('playing');
    soundEngine.playClick();
    return { ok: true };
  };

  const handleResetSlot = (slotId: SaveSlotId, name: string) =>
    executeProtectedSlotReset(slotId, name, 'normal_reset', 'playing');

  const handleOverwriteCorruptedSlot = (slotId: SaveSlotId, name: string) =>
    executeProtectedSlotReset(slotId, name, 'abandon_corrupted', 'playing');

  const handleRecoverSlotBackup = (slotId: SaveSlotId): { ok: boolean; message: string } => {
    const res = recoverSaveSlotFromBackup(slotId, Date.now());
    refreshSlotsSnapshot();
    setSelectedSlotId(slotId);
    if (!res.ok) {
      showToast(res.reason);
      return { ok: false, message: res.reason };
    }
    showToast(res.message);
    return { ok: true, message: res.message };
  };

  const handleRecoverSlotBackupToEmptySlot = (
    srcSlotId: SaveSlotId,
    targetEmptySlotId: SaveSlotId
  ): { ok: boolean; message: string } => {
    const res = recoverSaveSlotBackupIntoEmptySlot(srcSlotId, targetEmptySlotId, Date.now());
    refreshSlotsSnapshot();
    if (!res.ok) {
      showToast(res.reason);
      return { ok: false, message: res.reason };
    }
    setSelectedSlotId(targetEmptySlotId);
    showToast(res.message);
    return { ok: true, message: res.message };
  };

  if (shellState === 'title') {
    return (
      <TitleScreen
        slots={slotEntries}
        selectedSlotId={selectedSlotId}
        onSelectSlot={(slotId) => setSelectedSlotId(slotId)}
        migrationNotice={{
          status: initSystem.legacyMigrationStatus,
          migratedFromLegacy: initSystem.migratedFromLegacy,
          error: initSystem.migrationError,
        }}
        onContinueSlot={handleContinueSlot}
        onCreateNewSlot={handleCreateNewSlot}
        onResetSlot={handleResetSlot}
        onRecoverSlotBackup={handleRecoverSlotBackup}
        onRecoverSlotBackupToEmptySlot={handleRecoverSlotBackupToEmptySlot}
        onOverwriteCorruptedSlot={handleOverwriteCorruptedSlot}
      />
    );
  }

  // Gameplay action callbacks
  const handleAllocateAttr = (attr: keyof BaseAttributes, amount: number) => {
    let allocated = false;
    mutateGame((d) => {
      allocated = allocateAttributePoint(d, attr, amount);
    });
    if (allocated) {
      soundEngine.playClick();
    }
  };

  const handleTravelMap = (mapId: string) => {
    const targetMap = MAPS[mapId];
    if (targetMap?.restrictedReference || targetMap?.zoneType === 'restricted_reference') {
      showToast(`【${targetMap.name}】为受限参照区域，仅开放外围只读观测，禁止进入挂机或挑战。`);
      soundEngine.playClick();
      return;
    }
    const v12Check = canTravelVolume12Map(gameState, mapId);
    if (!v12Check.ok) {
      showToast(v12Check.reason ?? '暂不可前往该区域。');
      soundEngine.playClick();
      return;
    }
    mutateGame((d) => {
      if (d.unlockedMaps.includes(mapId)) {
        stopActivityIfLeavingCombatMap(d, mapId);
        d.currentMapId = mapId;
      }
    });
    soundEngine.playClick();
  };

  const handleStartCombat = (mapId: string, monsterId: string, autoContinue: boolean) => {
    mutateGame((d) => {
      const res = startCombatActivity(d, mapId, monsterId, autoContinue);
      if (!res.ok && res.reason) showToast(res.reason);
    });
    setActiveTab('combat');
    soundEngine.playClick();
  };

  const handleStartGather = (actionId: string) => {
    mutateGame((d) => {
      const res = startGatheringActivity(d, actionId);
      if (!res.ok && res.reason) showToast(res.reason);
    });
    soundEngine.playClick();
  };

  const handleStartCraft = (recipeId: string) => {
    mutateGame((d) => {
      const res = startCraftingActivity(d, recipeId);
      if (!res.ok && res.reason) showToast(res.reason);
    });
    soundEngine.playClick();
  };

  const handleStartCultivate = () => {
    mutateGame((d) => {
      startCultivatingActivity(d);
    });
    soundEngine.playClick();
  };

  const handleStartImmortalBranchTrain = (mode: 'qiBreathingTrain' | 'fiveElementsTrain') => {
    mutateGame((d) => {
      const res = startImmortalBranchTraining(d, mode);
      if (!res.ok && res.reason) showToast(res.reason);
      else showToast(mode === 'qiBreathingTrain' ? '已开启【灵气吐纳】240h 专修挂机！' : '已开启【五行修炼】240h 专修挂机！');
    });
    soundEngine.playClick();
  };

  const handleStopActivity = () => {
    mutateGame((d) => stopActivity(d));
    soundEngine.playClick();
  };

  const handleBreakthrough = () => {
    applyStateAction(
      (next) => {
        const res = attemptRealmBreakthrough(next);
        if (!res.ok) {
          showToast(res.reason ?? '尚未满足突破条件');
          return false;
        }
        soundEngine.playBreakthrough();
        setBreakthroughInfo({
          realmName: res.newRealmName ?? getRealmByIndex(next.realmIndex).fullName,
          awakenedImmortal: res.awakenedImmortal,
        });
        return true;
      },
      { persist: true }
    );
  };

  const handleEquip = (uid: string, options?: EquipInventoryItemOptions) => {
    mutateGame((d) => {
      const res = equipInventoryItem(d, uid, options);
      if (!res.ok) {
        showToast(res.reason ?? '无法穿戴');
      } else {
        if (res.slot) notifyQuestEvent(d, { type: 'equip', slot: res.slot });
        appendLog(d, 'system', '装备已穿戴，角色战力已更新。');
      }
    });
    soundEngine.playClick();
  };

  const handleUnequip = (slot: EquipmentSlot) => {
    mutateGame((d) => {
      unequipSlot(d, slot);
    });
    soundEngine.playClick();
  };

  const handleUseItem = (uid: string, qty = 1) => {
    mutateGame((d) => {
      const res = useConsumableItem(d, uid, qty);
      showToast(res.message);
    });
    soundEngine.playClick();
  };

  const handleSellItem = (uid: string, qty: number) => {
    mutateGame((d) => {
      const res = sellInventoryItem(d, uid, qty);
      if (!res.ok) showToast(res.reason ?? '无法出售');
      else showToast(`出售成功，获得 ${formatCompactCn(res.copperGained)} 铜钱`);
    });
    soundEngine.playClick();
  };

  const handleToggleLock = (uid: string) => {
    mutateGame((d) => {
      const item = d.inventory.find((i) => i.uid === uid);
      if (item) item.locked = !item.locked;
    });
  };

  const handleAutoEquipBest = () => {
    mutateGame((d) => {
      const res = autoEquipBestGear(d);
      if (res.changedCount === 0) {
        showToast('当前穿戴已是属性收益最高配置，无需更换。');
        return;
      }
      for (const slot of res.equippedSlots) {
        notifyQuestEvent(d, { type: 'equip', slot });
      }
      const delta = res.powerAfter - res.powerBefore;
      const deltaStr = delta >= 0 ? `战力 +${formatCompactCn(delta)}` : `综合收益已优化`;
      const msg = `一键配装完成：替换 ${res.changedCount} 件装备（${deltaStr}）。`;
      appendLog(d, 'system', msg, 'gold');
      showToast(msg);
      persistIfFormal(d);
    });
    soundEngine.playCraft();
  };

  const handleDismantleItem = (uid: string) => {
    mutateGame((d) => {
      const res = dismantleEquipmentItem(d, uid);
      if (!res.ok) {
        showToast(res.reason ?? '无法分解');
        return;
      }
      const matText = res.materialsGained.map((m) => `${m.name}×${m.quantity}`).join('、');
      const skillName = d.stage === 'immortal' ? '炼器' : '锻造';
      const msg = `分解成功：获得 ${matText}，${skillName}经验 +${res.xpGained}。`;
      appendLog(d, 'skill', msg, 'jade');
      showToast(msg);
      persistIfFormal(d);
    });
    soundEngine.playCraft();
  };

  const handleBatchDismantleEquipment = (maxRarity: ItemRarity | 'all') => {
    mutateGame((d) => {
      const res = batchDismantleUnlockedEquipment(d, maxRarity);
      if (res.dismantledCount === 0) {
        showToast('当前范围内没有可分解的未锁定装备。');
        return;
      }
      const matText = res.materialsGained.map((m) => `${m.name}×${m.quantity}`).join('、');
      const skillName = d.stage === 'immortal' ? '炼器' : '锻造';
      const msg = `一键分解 ${res.dismantledCount} 件装备：获得 ${matText}，${skillName}经验 +${res.xpGained}。`;
      appendLog(d, 'skill', msg, 'jade');
      showToast(msg);
      persistIfFormal(d);
    });
    soundEngine.playCraft();
  };

  const handleBatchSellEquipment = (maxRarity: ItemRarity | 'all') => {
    mutateGame((d) => {
      const res = batchSellUnlockedEquipment(d, maxRarity);
      if (res.soldCount === 0) {
        showToast('当前范围内没有可出售的未锁定装备。');
        return;
      }
      const msg = `一键出售 ${res.soldCount} 件装备，获得 ${formatCompactCn(res.copperGained)} 铜钱。`;
      appendLog(d, 'loot', msg, 'gold');
      showToast(msg);
      persistIfFormal(d);
    });
    soundEngine.playClick();
  };

  const handleBuyShopItem = (npcId: string, itemId: string, qty: number) => {
    mutateGame((d) => {
      const res = buyFromNpcShop(d, npcId, itemId, qty);
      if (!res.ok) showToast(res.reason ?? '购买失败');
      else showToast('购买成功！');
    });
    soundEngine.playClick();
  };

  const handleAcceptQuest = (questId: string) => {
    mutateGame((d) => {
      acceptQuest(d, questId);
    });
    soundEngine.playClick();
  };

  const handleClaimQuest = (questId: string) => {
    mutateGame((d) => {
      const res = claimQuestReward(d, questId);
      if (res.ok) showToast('任务奖励已收入囊中！');
    });
    soundEngine.playBreakthrough();
  };

  const handleGoToQuest = (questId: string) => {
    const dest = resolveQuestDestination(gameState, questId);
    if (!dest) return;
    if (dest.mapId && !dest.mapLocked && gameState.unlockedMaps.includes(dest.mapId)) {
      mutateGame((d) => {
        stopActivityIfLeavingCombatMap(d, dest.mapId!);
        d.currentMapId = dest.mapId!;
      });
    }
    if (dest.tab === 'exploration' && dest.mapId && dest.mapId !== XI_M17_MAP_ID) {
      setPreferredExplorationMapId(dest.mapId);
    }
    if (dest.chronicleSubTab) {
      setPreferredChronicleSubTab(dest.chronicleSubTab);
    }
    if (dest.npcId && !dest.mapLocked) {
      setPreferredNpcId(dest.npcId);
    }
    setActiveTab(dest.tab as NavTab);
    soundEngine.playClick();
    if (dest.toast) {
      showToast(dest.toast);
    }
  };

  const handleGoToItemSource = (itemId: string) => {
    const route = resolveItemAcquisition(gameState, itemId);
    if (route.skillId) {
      setPreferredSkillId(route.skillId);
    }
    if (route.mapId && !route.mapLocked && gameState.unlockedMaps.includes(route.mapId)) {
      mutateGame((d) => {
        stopActivityIfLeavingCombatMap(d, route.mapId!);
        d.currentMapId = route.mapId!;
      });
    }
    setActiveTab(route.tab as NavTab);
    soundEngine.playClick();
    if (route.toast) {
      showToast(route.toast);
    }
  };

  const handleGoToTrialBoss = (bossId: string, mapId?: string) => {
    const targetMapId = mapId ?? MONSTERS[bossId]?.mapId;
    if (!targetMapId) {
      showToast('未找到试炼首领对应的挑战地图。');
      return;
    }
    if (gameState.unlockedMaps.includes(targetMapId)) {
      handleStartCombat(targetMapId, bossId, false);
      return;
    }
    setActiveTab('map');
    soundEngine.playClick();
    const mapName = getDisplayMap(gameState, targetMapId).name;
    const bossName = MONSTERS[bossId]?.name ?? bossId;
    showToast(`需先解锁区域【${mapName}】，方可前往挑战试炼首领【${bossName}】。`);
  };

  const handleGoToExplorationMap = (mapId: string) => {
    setPreferredExplorationMapId(mapId);
    setActiveTab('exploration');
    soundEngine.playClick();
  };

  const handleUpdateSettings = (patch: Partial<AutoSettings>) => {
    mutateGame((d) => {
      d.settings = { ...d.settings, ...patch };
    });
  };

  const currentSpeed: GameSpeed = gameState.settings.gameSpeed ?? 1;

  const handleChangeSpeed = (speed: GameSpeed) => {
    applyStateAction(
      (d) => {
        d.settings.gameSpeed = speed;
      },
      { persist: true }
    );
    soundEngine.playClick();
  };

  const handleCycleSpeed = () => {
    const idx = GAME_SPEED_OPTIONS.indexOf(currentSpeed);
    const nextSpeed = GAME_SPEED_OPTIONS[(idx + 1) % GAME_SPEED_OPTIONS.length];
    handleChangeSpeed(nextSpeed);
  };

  const handleImportJson = (raw: string): { ok: boolean; message: string } => {
    const importNow = Date.now();
    if (isSandboxRef.current) {
      const res = importEncryptedSave(raw, importNow);
      if (!res.ok) {
        return { ok: false, message: res.reason };
      }
      latestStateRef.current = res.state;
      setGameState(res.state);
      if (!isModEnabled(res.state, 'perfect_zhetian') && MOD_ONLY_TABS.has(activeTab)) {
        setActiveTab('home');
      }
      return {
        ok: true,
        message: `沙盒模式内存导入成功：【${res.state.playerName}】（未写入任何正式存档槽）。`,
      };
    }

    const targetSlotId = activeSlotIdRef.current;
    if (!targetSlotId) {
      return { ok: false, message: '当前未激活任何存档槽位，无法执行导入。' };
    }
    const res = importEncryptedSaveIntoSlot(targetSlotId, raw, {
      confirmOverwrite: true,
      expectedExistingSaveId: expectedSaveIdRef.current,
      now: importNow,
    });
    if (!res.ok) {
      return { ok: false, message: res.reason };
    }
    const committedState: GameState = {
      ...res.state,
      lastSavedAt: res.updatedLastSavedAt,
    };
    const importedAuth = ensureV12BadEndingAuthorityNormalized(
      structuredClone(committedState),
      importNow
    );
    const importedStatus: SaveLoadStatus = importedAuth.lockedByBadEnding
      ? 'TERMINAL_LOCKED_WITH_STATE'
      : 'VALID';
    activateSlotSession(targetSlotId, committedState, importedStatus, 0);
    if (importedAuth.lockedByBadEnding) {
      setTerminalPersistStatus({
        slotId: targetSlotId,
        saveId: committedState.saveId,
        persisted: true,
      });
    }
    refreshSlotsSnapshot();
    if (!isModEnabled(committedState, 'perfect_zhetian') && MOD_ONLY_TABS.has(activeTab)) {
      setActiveTab('home');
    }
    const slotNum = getSaveSlotIndex(targetSlotId);
    return {
      ok: true,
      message: `成功导入加密存档至【存档槽位 ${slotNum}】：【${committedState.playerName}】${
        res.reassignedSaveId ? '（已为目标槽位分配独立 saveId）' : ''
      }${importedAuth.lockedByBadEnding ? '（含有效坏结局终局锁，已以只读模式载入）' : ''}！`,
    };
  };

  const handleSimulateOfflineDemo = (seconds: number) => {
    applyStateAction(
      (next) => {
        if (!next.offlineDemoUnlocked) return false;
        const report = calculateAndApplyOfflineProgress(next, seconds, { now: Date.now() });
        if (!report) return false;
        setOfflineReport(report);
      },
      { persist: true }
    );
  };

  const handleAcceptClue = (clueId: string) => {
    applyStateAction(
      (next) => {
        const res = acceptHistoricalClue(next, clueId);
        if (!res.ok) {
          if (res.reason) showToast(res.reason);
          return false;
        }
        if (res.message) showToast(res.message);
      },
      { persist: true }
    );
    soundEngine.playClick();
  };

  const handleExploreClue = (clueId: string) => {
    applyStateAction(
      (next) => {
        const clue = HISTORICAL_CLUE_MAP[clueId];
        if (clue && next.unlockedMaps.includes(clue.mapId) && next.currentMapId !== clue.mapId) {
          stopActivityIfLeavingCombatMap(next, clue.mapId);
          next.currentMapId = clue.mapId;
        }
        const res = investigateAcceptedClueOnMap(next, clueId);
        if (!res.ok) {
          if (res.reason) showToast(res.reason);
          return false;
        }
        if (res.pressureEncounter) {
          setAuraPressure(res.pressureEncounter);
        } else if (res.clue) {
          const fortunePart = res.fortune ? ` · 随机机缘【${res.fortune.label}】：${res.fortune.detail}` : '';
          showToast(`勘破异象【${res.clue.title}】${fortunePart}`);
        }
      },
      { persist: true }
    );
    soundEngine.playClick();
  };

  const handleInteractCharacter = (characterId: string) => {
    applyStateAction(
      (next) => {
        const res = interactWithCharacter(next, characterId);
        if (res.pressureEncounter) {
          setAuraPressure(res.pressureEncounter);
        } else {
          showToast(`${res.title}：${res.message}`);
        }
      },
      { persist: true }
    );
    soundEngine.playClick();
  };

  const handleStartCharacterVisitQuest = (characterId: string) => {
    applyStateAction(
      (next) => {
        const char = LEGEND_CHARACTER_MAP[characterId];
        if (char && next.unlockedMaps.includes(char.primaryMapId) && next.currentMapId !== char.primaryMapId) {
          stopActivityIfLeavingCombatMap(next, char.primaryMapId);
          next.currentMapId = char.primaryMapId;
        }
        const res = startCharacterVisitQuest(next, characterId);
        showToast(res.message);
        if (!res.ok) return false;
      },
      { persist: true }
    );
    soundEngine.playClick();
  };

  const handleClaimCharacterVisitQuest = (characterId: string) => {
    applyStateAction(
      (next) => {
        const char = LEGEND_CHARACTER_MAP[characterId];
        if (char && next.unlockedMaps.includes(char.primaryMapId) && next.currentMapId !== char.primaryMapId) {
          stopActivityIfLeavingCombatMap(next, char.primaryMapId);
          next.currentMapId = char.primaryMapId;
        }
        const res = claimCharacterVisitQuest(next, characterId);
        showToast(res.message);
        if (!res.ok) {
          soundEngine.playClick();
          return false;
        }
        soundEngine.playBreakthrough();
      },
      { persist: true }
    );
  };

  const handleNavigateToMap = (mapId: string) => {
    handleTravelMap(mapId);
    setActiveTab('map');
  };

  const handleUnlockTalent = (talentId: string) => {
    applyStateAction(
      (next) => {
        const res = unlockTalent(next, talentId);
        showToast(res.message);
        if (!res.ok) return false;
        soundEngine.playBreakthrough();
      },
      { persist: true }
    );
  };

  const handleUnlockDaoNode = (nodeId: string) => {
    applyStateAction(
      (next) => {
        const res = unlockDaoNode(next, nodeId);
        showToast(res.message);
        if (!res.ok) return false;
        const nextStats = computeDerivedStats(next);
        next.currentHp = Math.min(next.currentHp, nextStats.maxHp);
        next.currentQi = Math.min(next.currentQi, nextStats.maxQi);
        soundEngine.playClick();
      },
      { persist: true }
    );
  };

  const handleRefundDaoNode = (nodeId: string) => {
    applyStateAction(
      (next) => {
        const res = refundDaoNode(next, nodeId);
        showToast(res.message);
        if (!res.ok) return false;
        const nextStats = computeDerivedStats(next);
        next.currentHp = Math.min(next.currentHp, nextStats.maxHp);
        next.currentQi = Math.min(next.currentQi, nextStats.maxQi);
        soundEngine.playClick();
      },
      { persist: true }
    );
  };

  const handleResetDaoTree = () => {
    applyStateAction(
      (next) => {
        const res = resetDaoTree(next);
        showToast(res.message);
        const nextStats = computeDerivedStats(next);
        next.currentHp = Math.min(next.currentHp, nextStats.maxHp);
        next.currentQi = Math.min(next.currentQi, nextStats.maxQi);
        soundEngine.playClick();
      },
      { persist: true }
    );
  };

  const handleSwitchDaoPreset = (index: 0 | 1 | 2) => {
    applyStateAction(
      (next) => {
        const res = switchDaoTreePreset(next, index);
        if (res.changed || !res.ok) {
          showToast(res.message);
        }
        if (!res.ok || !res.changed) return false;
        const nextStats = computeDerivedStats(next);
        next.currentHp = Math.min(next.currentHp, nextStats.maxHp);
        next.currentQi = Math.min(next.currentQi, nextStats.maxQi);
        soundEngine.playClick();
      },
      { persist: true }
    );
  };

  const handleRenameDaoPreset = (index: 0 | 1 | 2, rawName: string) => {
    applyStateAction(
      (next) => {
        const res = renameDaoTreePreset(next, index, rawName);
        showToast(res.message);
        if (!res.ok) return false;
        soundEngine.playClick();
      },
      { persist: true }
    );
  };

  const handleImportDaoPreset = (code: string): { ok: boolean; message: string } => {
    const actionNow = Date.now();
    const writeGate = checkGlobalSaveWriteAccess(
      latestStateRef.current,
      actionNow,
      '导入道树预设'
    );
    if (!writeGate.allowed) {
      const msg = writeGate.reason ?? '当前存档已进入全局只读状态，禁止导入修改。';
      showToast(msg);
      return { ok: false, message: msg };
    }
    const next = structuredClone(latestStateRef.current);
    const res = importDaoTreePresetCode(next, code);
    showToast(res.message);
    if (!res.ok) {
      return { ok: false, message: res.message };
    }
    const nextStats = computeDerivedStats(next);
    next.currentHp = Math.min(next.currentHp, nextStats.maxHp);
    next.currentQi = Math.min(next.currentQi, nextStats.maxQi);
    soundEngine.playClick();
    const saveRes = persistIfFormal(next, { syncReactState: false });
    const committed = saveRes.ok ? { ...next, lastSavedAt: saveRes.updatedLastSavedAt } : next;
    latestStateRef.current = committed;
    setGameState(committed);
    return { ok: true, message: res.message };
  };

  const handleEquipTitle = (titleName: string | null) => {
    applyStateAction(
      (next) => {
        const res = equipTitle(next, titleName);
        showToast(res.message);
        if (!res.ok) return false;
      },
      { persist: true }
    );
    soundEngine.playClick();
  };

  const handleToggleTalent = (talentId: string) => {
    applyStateAction(
      (next) => {
        const res = toggleTalentActive(next, talentId);
        showToast(res.message);
        if (!res.ok) return false;
      },
      { persist: true }
    );
    soundEngine.playClick();
  };

  const handleComprehendTalent = (talentId: string) => {
    applyStateAction(
      (next) => {
        const res = comprehendTalent(next, talentId);
        showToast(res.message);
        if (!res.ok) return false;
        soundEngine.playClick();
      },
      { persist: true }
    );
  };

  const handleCompleteProjection = (characterId: string) => {
    applyStateAction(
      (next) => {
        const res = completeCharacterProjection(next, characterId);
        if (!res.ok) {
          showToast(res.reason ?? '尚未满足投影试炼条件');
          return false;
        }
        soundEngine.playBreakthrough();
        if (res.message) showToast(res.message);
      },
      { persist: true }
    );
  };

  const handleClaimInheritance = (characterId: string) => {
    applyStateAction(
      (next) => {
        const res = claimCharacterInheritance(next, characterId);
        if (!res.ok) {
          showToast(res.reason ?? '传承条件尚未圆满');
          return false;
        }
        soundEngine.playBreakthrough();
        if (res.message) showToast(res.message);
      },
      { persist: true }
    );
  };

  const handleToggleModPack = (modId: ModPackId, enabled: boolean) => {
    const lockPrecheck = getModToggleLockStatus(latestStateRef.current, modId, enabled);
    if (lockPrecheck.locked) {
      showToast(lockPrecheck.reason ?? '当前境界已超越真仙，已开启的 Mod 不可再关闭。');
      soundEngine.playClick();
      return;
    }
    const toggledOk = applyStateAction(
      (next) => {
        const res = toggleModPack(next, modId, enabled);
        showToast(res.message);
        if (!res.ok) {
          return false;
        }
      },
      { persist: true }
    );
    if (toggledOk && !enabled && MOD_ONLY_TABS.has(activeTab)) {
      setActiveTab('settings');
    }
    soundEngine.playClick();
  };

  const runGuardedActionResult = <T,>(
    operationLabel: string,
    action: (next: GameState) => T,
    fallbackOnBlocked: (reason: string) => T
  ): { result: T; blocked: boolean } => {
    let result: T | undefined;
    let blockedReason: string | undefined;
    applyStateAction(
      (next) => {
        result = action(next);
      },
      {
        persist: true,
        operationLabel,
        onBlocked: (reason) => {
          blockedReason = reason;
        },
      }
    );
    if (blockedReason !== undefined) {
      return { result: fallbackOnBlocked(blockedReason), blocked: true };
    }
    return {
      result: result ?? fallbackOnBlocked('当前操作未执行。'),
      blocked: false,
    };
  };

  const handleInvestigateNode = (nodeId: string, reply?: string) => {
    const res = executeInvestigateNodeTransaction(applyStateAction, nodeId, reply);
    if (!res.blockedByReadOnly) {
      showToast(res.message);
    }
    soundEngine.playClick();
    return res;
  };

  const handleNpcExplorationAction = (
    npcId: string,
    nodeId: string,
    kind: 'grant_item' | 'complete_dialogue' | 'handin_items'
  ) => {
    const res = executeNpcExplorationTransaction(applyStateAction, npcId, nodeId, kind);
    if (!res.blockedByReadOnly) {
      showToast(res.message);
    }
    if (res.ok) soundEngine.playBreakthrough();
    else soundEngine.playClick();
    return res;
  };

  const handleTalkQuestNpc = (npcId: string, questId: string) => {
    const res = executeTalkQuestNpcTransaction(applyStateAction, npcId, questId);
    if (!res.blockedByReadOnly) {
      showToast(res.message);
    }
    if (res.ok) soundEngine.playBreakthrough();
    else soundEngine.playClick();
    return res;
  };

  const handleStartTimedExploration = (nodeId: string) => {
    const res = executeStartTimedExplorationTransaction(applyStateAction, nodeId);
    if (!res.blockedByReadOnly) {
      showToast(res.message);
    }
    soundEngine.playClick();
    return res;
  };

  const handleSubmitPuzzle = (puzzleId: string, selectedIds: string[]) => {
    const { result: res, blocked } = runGuardedActionResult(
      '解谜推演',
      (next) => submitPuzzleAttempt(next, puzzleId, selectedIds),
      (reason) => ({
        ok: false,
        solved: false,
        stageAdvanced: false,
        perfectClear: false,
        message: reason,
      })
    );
    if (res.solved) soundEngine.playBreakthrough();
    else soundEngine.playClick();
    if (!blocked) showToast(res.message);
    return res;
  };

  const handleRevealPuzzleHint = (puzzleId: string, tier: 1 | 2 | 3) => {
    const { result: res } = runGuardedActionResult(
      '开启谜题提示',
      (next) => revealPuzzleHint(next, puzzleId, tier),
      (reason) => ({ ok: false, message: reason })
    );
    soundEngine.playClick();
    return res;
  };

  const handleSecretRealmEncounter = (mapId: string) => {
    const { result: res, blocked } = runGuardedActionResult(
      '秘境探索',
      (next) => triggerSecretRealmEncounter(next, mapId),
      (reason) => ({ ok: false, title: '全局只读终局态', message: reason, progress: 0 })
    );
    if (!blocked) showToast(res.message);
    if (res.ok) soundEngine.playGather();
    else soundEngine.playClick();
    return res;
  };

  const handleStartAgilityTrial = () => {
    const { result: res, blocked } = runGuardedActionResult(
      '鲲鹏身法试炼',
      (next) => startKunpengAgilityTrial(next),
      (reason) => ({ ok: false, message: reason })
    );
    if (!blocked) showToast(res.message);
    soundEngine.playClick();
    return res;
  };

  const handleSubmitAgilityWave = (optionId: string) => {
    const { result: res, blocked } = runGuardedActionResult(
      '提交鲲鹏身法试炼波次',
      (next) => submitKunpengAgilityWave(next, optionId),
      (reason) => ({ ok: false, cleared: false, failed: false, message: reason })
    );
    if (!blocked) showToast(res.message);
    if (res.cleared) soundEngine.playBreakthrough();
    else soundEngine.playClick();
    return res;
  };

  const handleAdvanceKunpengStage = () => {
    const { result: res, blocked } = runGuardedActionResult(
      '推进十凶鲲鹏传承',
      (next) => advanceKunpengStage(next),
      (reason) => ({ ok: false, message: reason })
    );
    if (!blocked) showToast(res.message);
    if (res.ok) soundEngine.playBreakthrough();
    else soundEngine.playClick();
    return res;
  };

  const handleEnterVirtualGodRealm = () => {
    const { result: res, blocked } = runGuardedActionResult(
      '进入虚神界',
      (next) => enterVirtualGodRealm(next),
      (reason) => ({ ok: false, message: reason })
    );
    if (!blocked) showToast(res.message);
    if (res.ok) soundEngine.playBreakthrough();
    else soundEngine.playClick();
    return res;
  };

  const handleRestVirtualGodSpirit = () => {
    const { result: res, blocked } = runGuardedActionResult(
      '虚神界凝神休整',
      (next) => restVirtualGodSpirit(next),
      (reason) => ({ ok: false, message: reason })
    );
    if (!blocked) showToast(res.message);
    soundEngine.playClick();
    return res;
  };

  const handleRunVirtualGodTrial = (trialId: string, puzzleAnswerId?: string) => {
    const { result: res, blocked } = runGuardedActionResult(
      '挑战虚神界试炼',
      (next) => runVirtualGodTrial(next, trialId, { puzzleAnswerId }),
      (reason) => ({ ok: false, won: false, message: reason })
    );
    if (!blocked) showToast(res.message);
    if (res.won) soundEngine.playBreakthrough();
    else soundEngine.playClick();
    return res;
  };

  const handleChallengeGeniusRival = (rivalId: string) => {
    const { result: res, blocked } = runGuardedActionResult(
      '挑战虚神界天骄',
      (next) => challengeGeniusRival(next, rivalId),
      (reason) => ({ ok: false, won: false, message: reason })
    );
    if (!blocked) showToast(res.message);
    if (res.won) soundEngine.playBreakthrough();
    else soundEngine.playClick();
    return res;
  };

  const handleLeaveRealmRecord = () => {
    const { result: res, blocked } = runGuardedActionResult(
      '留存虚神界境界碑影',
      (next) => leaveRealmRecordProjection(next),
      (reason) => ({ ok: false, message: reason })
    );
    if (!blocked) showToast(res.message);
    if (res.ok) soundEngine.playBreakthrough();
    else soundEngine.playClick();
    return res;
  };

  const handleChallengeRealmRecord = (targetRealmIndex: number) => {
    const { result: res, blocked } = runGuardedActionResult(
      '挑战虚神界境界碑影',
      (next) => challengeRealmRecordProjection(next, targetRealmIndex),
      (reason) => ({ ok: false, won: false, message: reason })
    );
    if (!blocked) showToast(res.message);
    if (res.won) soundEngine.playBreakthrough();
    else soundEngine.playClick();
    return res;
  };

  const handleRunKunpengDrill = (styleId: CombatStyleId) => {
    const { result: res, blocked } = runGuardedActionResult(
      '鲲鹏战法协同演练',
      (next) => runKunpengStyleSynergyDrill(next, styleId),
      (reason) => ({ ok: false, message: reason })
    );
    if (!blocked) showToast(res.message);
    if (res.ok) soundEngine.playBreakthrough();
    else soundEngine.playClick();
    return res;
  };

  const handlePurchaseVgrShopItem = (shopItemId: string, targetTalentId?: string) => {
    const { result: res, blocked } = runGuardedActionResult(
      '购买虚神界宝阁物品',
      (next) => purchaseVirtualGodShopItem(next, shopItemId, targetTalentId),
      (reason) => ({ ok: false, message: reason })
    );
    if (!blocked) showToast(res.message);
    if (res.ok) soundEngine.playCraft();
    else soundEngine.playClick();
    return res;
  };

  const handleSelectCombatStyle = (styleId: CombatStyleId) => {
    mutateGame((d) => {
      const res = setActiveCombatStyle(d, styleId);
      showToast(res.message);
      persistIfFormal(d);
    });
    soundEngine.playClick();
  };

  const handleUpdateCombatStrategy = (patch: Partial<AutoCombatStrategy>) => {
    mutateGame((d) => {
      updateAutoCombatStrategy(d, patch);
      persistIfFormal(d);
    });
  };

  const handleReorderSkillRule = (techniqueId: string, direction: 'up' | 'down') => {
    mutateGame((d) => {
      reorderSkillRule(d, techniqueId, direction);
      persistIfFormal(d);
    });
    soundEngine.playClick();
  };

  const handleUpdateSkillRule = (
    techniqueId: string,
    patch: Partial<Pick<SkillRuleEntry, 'enabled' | 'condition'>>
  ) => {
    mutateGame((d) => {
      updateSkillRule(d, techniqueId, patch);
      persistIfFormal(d);
    });
  };

  const handleSaveCombatPreset = (name: string) => {
    mutateGame((d) => {
      const res = saveCombatPreset(d, name);
      showToast(res.message);
      persistIfFormal(d);
    });
    soundEngine.playCraft();
  };

  const handleApplyCombatPreset = (presetId: string) => {
    mutateGame((d) => {
      const res = applyCombatPreset(d, presetId);
      showToast(res.message);
      persistIfFormal(d);
    });
    soundEngine.playClick();
  };

  const handleDeleteCombatPreset = (presetId: string) => {
    mutateGame((d) => {
      const res = deleteCombatPreset(d, presetId);
      showToast(res.message);
      persistIfFormal(d);
    });
    soundEngine.playClick();
  };

  const handleRedeemCdk = (rawCode: string): { ok: boolean; message: string } => {
    const actionNow = Date.now();
    const writeGate = checkGlobalSaveWriteAccess(
      latestStateRef.current,
      actionNow,
      '兑换CDK礼包'
    );
    if (!writeGate.allowed) {
      const msg = writeGate.reason ?? '当前存档已进入全局只读状态，禁止兑换修改。';
      showToast(msg);
      return { ok: false, message: msg };
    }
    const next = structuredClone(latestStateRef.current);
    const res = redeemCdkCode(next, rawCode);
    if (res.ok) {
      latestStateRef.current = next;
      setGameState(next);
      persistIfFormal(next, { now: actionNow });
      soundEngine.playBreakthrough();
      showToast(res.message);
    } else {
      showToast(res.message);
    }
    return { ok: res.ok, message: res.message };
  };

  const handleEnterSandbox = () => {
    if (isSandboxMode) return;
    const actionNow = Date.now();
    const writeGate = checkGlobalSaveWriteAccess(
      latestStateRef.current,
      actionNow,
      '进入调试沙盒'
    );
    if (!writeGate.allowed) {
      showToast(writeGate.reason ?? '当前存档已进入全局只读终局态，禁止启用沙盒修改。');
      return;
    }
    const targetSlotId = activeSlotIdRef.current;
    if (!targetSlotId) {
      showToast('进入沙盒失败：当前未绑定有效存档槽位。');
      return;
    }
    const originState = latestStateRef.current;
    const bakRes = saveSlotSandboxBackup(targetSlotId, originState);
    if (!bakRes.ok) {
      showToast(`进入沙盒失败：无法创建安全沙盒备份（${bakRes.reason ?? '未知错误'}）。`);
      return;
    }
    sandboxOriginSlotIdRef.current = targetSlotId;
    sandboxOriginSaveIdRef.current = originState.saveId;
    const sandboxClone = cloneStateForSandbox(originState);
    isSandboxRef.current = true;
    setIsSandboxMode(true);
    setGameState(sandboxClone);
    showToast(
      `已进入隔离调试沙盒（存档 ${getSaveSlotIndex(targetSlotId)}）：正式存档已加密绑定备份，沙盒内任何操作均不会覆盖正式存档。`
    );
    soundEngine.playClick();
  };

  const handleExitSandbox = () => {
    const exitNow = Date.now();
    const targetSlotId = sandboxOriginSlotIdRef.current ?? activeSlotIdRef.current;
    const targetSaveId = sandboxOriginSaveIdRef.current ?? expectedSaveIdRef.current ?? undefined;
    const restored = targetSlotId
      ? restoreSlotSandboxBackup(targetSlotId, targetSaveId, exitNow)
      : null;
    sandboxOriginSlotIdRef.current = null;
    sandboxOriginSaveIdRef.current = null;
    isSandboxRef.current = false;
    setIsSandboxMode(false);
    if (restored && targetSlotId) {
      const auth = ensureV12BadEndingAuthorityNormalized(structuredClone(restored), exitNow);
      activateSlotSession(
        targetSlotId,
        restored,
        auth.lockedByBadEnding ? 'TERMINAL_LOCKED_WITH_STATE' : 'VALID',
        0
      );
      showToast(`已退出沙盒并无损恢复【存档 ${getSaveSlotIndex(targetSlotId)}】正式存档！`);
    } else {
      showToast('已退出沙盒模式。');
    }
    soundEngine.playClick();
  };

  const handleSandboxAction = (action: SandboxActionType) => {
    if (!isSandboxMode) {
      showToast('请先点击「进入隔离调试沙盒」后再执行调试操作。');
      return;
    }
    const next = cloneStateForSandbox(latestStateRef.current);
    if (action === 'jump_immortal_prologue') {
        toggleModPack(next, 'perfect_zhetian', true);
        next.stage = 'immortal';
        next.spiritRoot.awakened = true;
        if (next.realmIndex < 13) next.realmIndex = 13;
        if (!next.unlockedMaps.includes('crimson_mountain')) {
          next.unlockedMaps.push('crimson_mountain');
        }
        syncAllWorldLore(next);
        syncUnlockedMaps(next);
        showToast('沙盒：已跳转至炼气期并开启《完美世界 × 遮天》第一卷序章。');
      } else if (action === 'simulate_volume1_clear') {
        toggleModPack(next, 'perfect_zhetian', true);
        next.stage = 'immortal';
        next.spiritRoot.awakened = true;
        if (next.realmIndex < 18) next.realmIndex = 18;
        next.defeatedBosses.push(
          'void_spirit_sovereign',
          'baiduan_stone_ape',
          'baiduan_ancient_beast',
          'kunpeng_trial_avatar',
          'kunpeng_remnant'
        );
        next.codex.monsters['wilderness_horn_wolf'] = Math.max(
          3,
          next.codex.monsters['wilderness_horn_wolf'] ?? 0
        );
        next.codex.monsters['wilderness_scaled_boar'] = Math.max(
          3,
          next.codex.monsters['wilderness_scaled_boar'] ?? 0
        );
        next.codex.monsters['baiduan_silver_roc'] = Math.max(
          3,
          next.codex.monsters['baiduan_silver_roc'] ?? 0
        );
        next.codex.monsters['baiduan_ancient_beast'] = Math.max(
          2,
          next.codex.monsters['baiduan_ancient_beast'] ?? 0
        );
        next.codex.monsters['kunpeng_sea_serpent'] = Math.max(
          3,
          next.codex.monsters['kunpeng_sea_serpent'] ?? 0
        );
        next.codex.monsters['kunpeng_rune_warden'] = Math.max(
          1,
          next.codex.monsters['kunpeng_rune_warden'] ?? 0
        );
        for (const puz of Object.values(EXPLORATION_PUZZLES)) {
          const linked = EXPLORATION_NODES.find((n) => n.puzzleId === puz.id);
          if (linked && linked.category === 'hidden') continue;
          for (const st of puz.stages) {
            submitPuzzleAttempt(next, puz.id, st.solution);
          }
        }
        for (const node of EXPLORATION_NODES) {
          if (node.category !== 'main') continue;
          if (!next.unlockedMaps.includes(node.mapId)) {
            next.unlockedMaps.push(node.mapId);
          }
          next.currentMapId = node.mapId;
          if (node.actionType === 'npc_item_ritual' && node.npcDialogue?.grantItemBeforeComplete) {
            interactNpcForExploration(
              next,
              node.npcDialogue.grantItemBeforeComplete.giverNpcId,
              node.id,
              'grant_item'
            );
          }
          if (
            (node.actionType === 'npc_dialogue' || node.actionType === 'npc_item_ritual') &&
            node.targetNpcId
          ) {
            interactNpcForExploration(next, node.targetNpcId, node.id, 'complete_dialogue');
          } else if (node.actionType === 'timed_observation') {
            startTimedExploration(next, node.id);
            tickExplorationTimers(next, (node.observationDurationSec ?? 600) + 1);
          } else {
            investigateExplorationNode(next, node.id);
          }
        }
        syncAllWorldLore(next);
        syncUnlockedMaps(next);
        showToast('沙盒：已模拟贯通第一卷全部主线探索与鲲鹏巢初步资格。');
      } else if (action === 'simulate_volume2_ready') {
        toggleModPack(next, 'perfect_zhetian', true);
        next.stage = 'immortal';
        next.spiritRoot.awakened = true;
        if (next.realmIndex < 19) next.realmIndex = 19;
        next.skills.footwork.level = Math.max(30, next.skills.footwork.level);
        const flagsToAdd = [
          'flag_v1_kunpeng_qualified',
          'flag_v2_bh_entered',
          'flag_v2_beihai_outer_cleared',
          'flag_v2_outer_nest_cleared',
          'flag_v2_outer_hall_cleared',
          'flag_v2_core_qualified',
          'flag_ten_fiend_rumor_true_dragon',
          'flag_ten_fiend_rumor_phoenix',
          'flag_ten_fiend_rumor_sword_grass',
        ];
        for (const fl of flagsToAdd) {
          if (!next.lore.plotFlags.includes(fl)) next.lore.plotFlags.push(fl);
        }
        const v2Maps = [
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
        ];
        for (const mId of v2Maps) {
          if (!next.unlockedMaps.includes(mId)) next.unlockedMaps.push(mId);
        }
        if (!next.defeatedBosses.includes('kpc_kunpeng_echo')) {
          next.defeatedBosses.push('kpc_kunpeng_echo');
        }
        addItemToInventory(next, 'eq_qingfeng_jade_pendant', 1, { rarityOverride: 'rare' });
        addItemToInventory(next, 'eq_gale_feather_boots', 1, { rarityOverride: 'epic' });
        addItemToInventory(next, 'eq_kunpeng_wind_cloak', 1, { rarityOverride: 'legendary' });
        addItemToInventory(next, 'pill_kunpeng_gale', 5);
        addItemToInventory(next, 'pill_sword_focus', 5);
        addItemToInventory(next, 'item_kunpeng_feather', 12);
        addItemToInventory(next, 'mat_kunpeng_essence', 12);
        addItemToInventory(next, 'mat_beihai_coral', 12);
        addItemToInventory(next, 'mat_yin_sea_pearl', 12);
        for (const node of EXPLORATION_NODES) {
          if (
            node.category === 'main' &&
            [
              'crimson_mountain',
              'stone_village',
              'great_wilderness',
              'baiduan_mountain',
              'kunpeng_nest',
            ].includes(node.mapId) &&
            !next.exploration!.completedNodes.includes(node.id)
          ) {
            next.exploration!.completedNodes.push(node.id);
          }
        }
        syncAllWorldLore(next);
        syncTenFiendsProgress(next);
        syncUnlockedMaps(next);
        const derivedReady = computeDerivedStats(next);
        next.currentHp = derivedReady.maxHp;
        next.currentQi = derivedReady.maxQi;
        showToast('沙盒：第二卷《北海鲲鹏巢》五层秘境、身法试炼与十凶传承殿已就绪！');
      } else if (action === 'simulate_volume3_ready') {
        toggleModPack(next, 'perfect_zhetian', true);
        next.stage = 'immortal';
        next.spiritRoot.awakened = true;
        if (next.realmIndex < 20) next.realmIndex = 20;
        next.skills.footwork.level = Math.max(35, next.skills.footwork.level);
        const v3Flags = [
          'flag_v1_kunpeng_qualified',
          'flag_v2_bh_entered',
          'flag_v2_beihai_outer_cleared',
          'flag_v2_outer_nest_cleared',
          'flag_v2_outer_hall_cleared',
          'flag_v2_core_qualified',
          'flag_v2_kunpeng_trial_cleared',
          'flag_v2_ten_fiends_qualified',
        ];
        for (const fl of v3Flags) {
          if (!next.lore.plotFlags.includes(fl)) next.lore.plotFlags.push(fl);
        }
        for (const cId of ['clue_stone_village_willow', 'clue_baiduan_ten_vicious']) {
          if (!next.lore.discoveredClues.includes(cId)) next.lore.discoveredClues.push(cId);
        }
        addItemToInventory(next, 'item_kunpeng_inheritance_mark', 1);
        for (const mId of ['kunpeng_trial_sanctum', 'region_huang']) {
          if (!next.unlockedMaps.includes(mId)) next.unlockedMaps.push(mId);
        }
        for (const node of EXPLORATION_NODES) {
          if (
            node.category === 'main' &&
            node.mapId === 'kunpeng_trial_sanctum' &&
            !next.exploration!.completedNodes.includes(node.id)
          ) {
            next.exploration!.completedNodes.push(node.id);
          }
        }
        syncAllWorldLore(next);
        syncTenFiendsProgress(next);
        if (next.tenFiends && next.tenFiends.entries.kunpeng.stage < 3) {
          next.tenFiends.entries.kunpeng.stage = 3;
        }
        enterVirtualGodRealm(next);
        syncUnlockedMaps(next);
        const derivedReady = computeDerivedStats(next);
        next.currentHp = derivedReady.maxHp;
        next.currentQi = derivedReady.maxQi;
        showToast('沙盒：第三卷《虚神界与下界八域》准入条件与荒域入口已全部就绪！');
      } else if (action === 'simulate_volume4_ready') {
        toggleModPack(next, 'perfect_zhetian', true);
        next.stage = 'immortal';
        next.spiritRoot.awakened = true;
        if (next.realmIndex < 21) next.realmIndex = 21;
        next.baseAttributes.strength = Math.max(next.baseAttributes.strength, 18000);
        next.baseAttributes.constitution = Math.max(next.baseAttributes.constitution, 18000);
        next.baseAttributes.agility = Math.max(next.baseAttributes.agility, 16000);
        next.baseAttributes.boneRoot = Math.max(next.baseAttributes.boneRoot, 16000);
        next.baseAttributes.comprehension = Math.max(next.baseAttributes.comprehension, 16000);
        next.skills.mining.level = Math.max(76, next.skills.mining.level);
        next.skills.herbalism.level = Math.max(76, next.skills.herbalism.level);
        next.skills.hunting.level = Math.max(76, next.skills.hunting.level);
        next.skills.fishing.level = Math.max(76, next.skills.fishing.level);
        const v4PrepFlags = [
          'flag_v1_kunpeng_qualified',
          'flag_v2_kunpeng_trial_cleared',
          'flag_v2_ten_fiends_qualified',
          'flag_r3_xuan_cleared',
          'flag_v3_eight_regions_cleared',
          'flag_v4_upper_realm_entered',
          'flag_v4_gate_cleared',
          'flag_v4_prov_fire_cleared',
          'flag_v4_prov_stone_cleared',
          'flag_v4_prov_herb_cleared',
          'flag_v4_prov_clan_cleared',
          'flag_v4_prov_beast_cleared',
          'flag_v4_prov_battle_cleared',
          'flag_v4_prov_sin_cleared',
          'flag_v4_academy_outer_cleared',
        ];
        for (const fl of v4PrepFlags) {
          if (!next.lore.plotFlags.includes(fl)) next.lore.plotFlags.push(fl);
        }
        for (const cId of [
          'clue_stone_village_willow',
          'clue_baiduan_ten_vicious',
          'clue_v4_gate_map',
          'clue_v4_fire_yuechan_qingyi',
          'clue_v4_clan_cao_reincarnation',
          'clue_v4_beast_sky_ant',
        ]) {
          if (!next.lore.discoveredClues.includes(cId)) next.lore.discoveredClues.push(cId);
        }
        if (next.tenFiends) {
          next.tenFiends.qualified = true;
          next.tenFiends.entries.kunpeng.stage = Math.max(
            next.tenFiends.entries.kunpeng.stage,
            3
          ) as 0 | 1 | 2 | 3 | 4 | 5;
        }
        enterVirtualGodRealm(next);
        if (next.virtualGodRealm && next.virtualGodRealm.clearedTrials.length < 2) {
          next.virtualGodRealm.clearedTrials = ['vgr_t_init_1', 'vgr_t_stele_1'];
        }
        enterUpperRealm(next);
        // Mark 16 Vol4 nodes complete so Celestial Academy admission can be tested immediately
        let addedNodes = 0;
        for (const node of EXPLORATION_NODES) {
          if (node.id.startsWith('node_v4_') && addedNodes < 16) {
            if (!next.exploration!.completedNodes.includes(node.id)) {
              next.exploration!.completedNodes.push(node.id);
            }
            addedNodes += 1;
          }
        }
        addItemToInventory(next, 'mat_v4_fire_divine_crystal', 4);
        addItemToInventory(next, 'mat_v4_academy_dao_ink', 4);
        addItemToInventory(next, 'mat_upper_affix_crystal', 4);
        syncAllWorldLore(next);
        syncUpperRealmProgress(next);
        syncUnlockedMaps(next);
        const derivedReady = computeDerivedStats(next);
        next.currentHp = derivedReady.maxHp;
        next.currentQi = derivedReady.maxQi;
        showToast('沙盒：第四卷《三千道州·上界风云》道州星图、仙古遗地与天神书院考核已全部就绪！');
      } else if (action === 'simulate_volume5_ready') {
        if (!isModEnabled(next, 'perfect_zhetian')) {
          toggleModPack(next, 'perfect_zhetian', true);
        }
        next.stage = 'immortal';
        next.spiritRoot.awakened = true;
        next.realmIndex = Math.max(next.realmIndex, 22);
        next.copper = Math.max(next.copper, 50_000_000);
        next.cultivationXp = Math.max(next.cultivationXp, 500_000_000);
        next.baseAttributes = {
          strength: Math.max(next.baseAttributes.strength, 1_800_000),
          constitution: Math.max(next.baseAttributes.constitution, 1_800_000),
          agility: Math.max(next.baseAttributes.agility, 1_500_000),
          boneRoot: Math.max(next.baseAttributes.boneRoot, 1_500_000),
          comprehension: Math.max(next.baseAttributes.comprehension, 1_200_000),
        };
        for (const f of [
          'flag_v1_kunpeng_qualified',
          'flag_v2_kunpeng_trial_cleared',
          'flag_v2_ten_fiends_qualified',
          'flag_r3_xuan_cleared',
          'flag_v3_eight_regions_cleared',
          'flag_v4_upper_realm_entered',
          'flag_v4_xiangu_l1_cleared',
          'flag_v4_xiangu_l2_cleared',
          'flag_v4_xiangu_l3_cleared',
          'flag_v4_xiangu_l4_cleared',
        ]) {
          if (!next.lore.plotFlags.includes(f)) next.lore.plotFlags.push(f);
        }
        enterUpperRealm(next);
        enterNineHeavens(next);
        addItemToInventory(next, 'mat_v5_battlefield_metal', 10);
        addItemToInventory(next, 'mat_v5_broken_immortal_gold', 6);
        addItemToInventory(next, 'mat_v5_ancient_beast_bone', 10);
        addItemToInventory(next, 'mat_v5_war_supply', 10);
        addItemToInventory(next, 'mat_v5_array_rune_stone', 12);
        addItemToInventory(next, 'mat_v5_ancient_herb', 10);
        addItemToInventory(next, 'item_v5_array_repair_kit', 2);
        syncAllWorldLore(next);
        syncNineHeavensProgress(next);
        syncUnlockedMaps(next);
        const derivedReady = computeDerivedStats(next);
        next.currentHp = derivedReady.maxHp;
        next.currentQi = derivedReady.maxQi;
        showToast('沙盒：第五卷《九天十地·边荒帝关前奏》星图、遗民谷、古代阵线材料与渡劫战力已全部就绪！');
      } else if (action === 'simulate_volume6_ready') {
        if (!isModEnabled(next, 'perfect_zhetian')) {
          toggleModPack(next, 'perfect_zhetian', true);
        }
        next.stage = 'immortal';
        next.spiritRoot.awakened = true;
        next.realmIndex = Math.max(next.realmIndex, 23);
        next.copper = Math.max(next.copper, 120_000_000);
        next.cultivationXp = Math.max(next.cultivationXp, 1_200_000_000);
        next.baseAttributes = {
          strength: Math.max(next.baseAttributes.strength, 4_500_000),
          constitution: Math.max(next.baseAttributes.constitution, 4_500_000),
          agility: Math.max(next.baseAttributes.agility, 3_800_000),
          boneRoot: Math.max(next.baseAttributes.boneRoot, 3_500_000),
          comprehension: Math.max(next.baseAttributes.comprehension, 3_000_000),
        };
        for (const f of [
          'flag_v1_kunpeng_qualified',
          'flag_v2_kunpeng_trial_cleared',
          'flag_v2_ten_fiends_qualified',
          'flag_r3_xuan_cleared',
          'flag_v3_eight_regions_cleared',
          'flag_v4_upper_realm_entered',
          'flag_v4_xiangu_l1_cleared',
          'flag_v4_xiangu_l2_cleared',
          'flag_v4_xiangu_l3_cleared',
          'flag_v4_xiangu_l4_cleared',
          'flag_v5_entered',
          'flag_v5_imperial_pass_permit',
          'flag_v5_oic_route_found',
          'flag_v5_exotic_history_clue',
          'flag_v6_exotic_realm_unlocked',
        ]) {
          if (!next.lore.plotFlags.includes(f)) next.lore.plotFlags.push(f);
        }
        enterUpperRealm(next);
        enterNineHeavens(next);
        qualifyForImperialPass(next);
        enterExoticRealmPrelude(next);
        // Solve Sky Abyss seal puzzle and grant materials so sandbox testers can walk all 7 steps directly
        if (!next.exploration.puzzles['puz_v6_sky_abyss_seal']) {
          next.exploration.puzzles['puz_v6_sky_abyss_seal'] = {
            puzzleId: 'puz_v6_sky_abyss_seal',
            solved: true,
            currentStage: 2,
            attempts: 1,
            hintsUnlocked: 0,
            perfectClear: true,
          };
        } else {
          next.exploration.puzzles['puz_v6_sky_abyss_seal'].solved = true;
        }
        addItemToInventory(next, 'mat_v6_barrier_crystal', 10);
        addItemToInventory(next, 'mat_v6_exotic_xuan_gold', 10);
        addItemToInventory(next, 'mat_v6_battlefield_blood_crystal', 8);
        addItemToInventory(next, 'mat_v6_exotic_spirit_herb', 10);
        addItemToInventory(next, 'mat_v6_royal_crest_fragment', 8);
        addItemToInventory(next, 'mat_v6_ancient_law_crystal', 8);
        addItemToInventory(next, 'mat_v6_weapon_remnant', 8);
        addItemToInventory(next, 'item_v6_channel_stabilizer', 3);
        addItemToInventory(next, 'item_v6_disguise_talisman', 4);
        addItemToInventory(next, 'pill_v6_abyss_clarity_pill', 4);
        syncAllWorldLore(next);
        syncNineHeavensProgress(next);
        syncExoticRealmProgress(next);
        syncUnlockedMaps(next);
        const derivedReady = computeDerivedStats(next);
        next.currentHp = derivedReady.maxHp;
        next.currentQi = derivedReady.maxQi;
        showToast('沙盒：第六卷《异域·不朽王族》跨越天渊、异域材料与真仙战力已全部就绪！');
      } else if (action === 'simulate_volume7_ready') {
        if (!isModEnabled(next, 'perfect_zhetian')) {
          toggleModPack(next, 'perfect_zhetian', true);
        }
        next.stage = 'immortal';
        next.spiritRoot.awakened = true;
        next.realmIndex = Math.max(next.realmIndex, 24);
        next.copper = Math.max(next.copper, 300_000_000);
        next.cultivationXp = Math.max(next.cultivationXp, 3_000_000_000);
        next.baseAttributes = {
          strength: Math.max(next.baseAttributes.strength, 12_000_000),
          constitution: Math.max(next.baseAttributes.constitution, 12_000_000),
          agility: Math.max(next.baseAttributes.agility, 10_000_000),
          boneRoot: Math.max(next.baseAttributes.boneRoot, 9_000_000),
          comprehension: Math.max(next.baseAttributes.comprehension, 8_000_000),
        };
        next.skills.mining.level = Math.max(next.skills.mining.level, 60);
        next.skills.herbalism.level = Math.max(next.skills.herbalism.level, 60);
        next.skills.hunting.level = Math.max(next.skills.hunting.level, 60);
        next.skills.fishing.level = Math.max(next.skills.fishing.level, 60);
        next.skills.forging.level = Math.max(next.skills.forging.level, 55);
        next.skills.alchemy.level = Math.max(next.skills.alchemy.level, 55);
        next.skills.pillRefining.level = Math.max(next.skills.pillRefining.level, 55);
        next.skills.artifactForging.level = Math.max(next.skills.artifactForging.level, 55);
        for (const f of [
          'flag_v1_kunpeng_qualified',
          'flag_v2_kunpeng_trial_cleared',
          'flag_v2_ten_fiends_qualified',
          'flag_r3_xuan_cleared',
          'flag_v3_eight_regions_cleared',
          'flag_v4_upper_realm_entered',
          'flag_v4_xiangu_l1_cleared',
          'flag_v4_xiangu_l2_cleared',
          'flag_v4_xiangu_l3_cleared',
          'flag_v4_xiangu_l4_cleared',
          'flag_v5_entered',
          'flag_v5_imperial_pass_permit',
          'flag_v5_oic_route_found',
          'flag_v5_exotic_history_clue',
          'flag_v6_exotic_realm_unlocked',
          'flag_v6_exotic_border_reached',
          'flag_v6_royal_ancestral_surveyed',
          'flag_v6_imperial_archive_surveyed',
          'flag_v6_artifact_secret_stage7',
          'flag_v7_exotic_war_prelude',
        ]) {
          if (!next.lore.plotFlags.includes(f)) next.lore.plotFlags.push(f);
        }
        enterUpperRealm(next);
        enterNineHeavens(next);
        qualifyForImperialPass(next);
        enterExoticRealmPrelude(next);
        if (next.exoticRealm) {
          next.exoticRealm.skyAbyssStep = 7;
          next.exoticRealm.stablePassageUnlocked = true;
          next.exoticRealm.artifactSecretStage = 7;
          next.exoticRealm.volume7PreludeUnlocked = true;
        }
        enterBorderWar(next);
        addItemToInventory(next, 'mat_v7_war_ration_pack', 12);
        addItemToInventory(next, 'mat_v7_frontline_array_core', 12);
        addItemToInventory(next, 'mat_v7_blood_oath_sigil', 12);
        addItemToInventory(next, 'mat_v7_exotic_cipher_scroll', 10);
        addItemToInventory(next, 'mat_v7_barrier_mending_jade', 10);
        addItemToInventory(next, 'mat_v7_war_relic_shard', 10);
        addItemToInventory(next, 'item_v7_formation_repair_seal', 4);
        addItemToInventory(next, 'item_v7_convoy_ward_banner', 4);
        addItemToInventory(next, 'pill_v7_morale_vigor_pill', 4);
        syncAllWorldLore(next);
        syncNineHeavensProgress(next);
        syncExoticRealmProgress(next);
        syncBorderWarProgress(next);
        syncUnlockedMaps(next);
        const derivedReady = computeDerivedStats(next);
        next.currentHp = derivedReady.maxHp;
        next.currentQi = derivedReady.maxQi;
        showToast('沙盒：第七卷《异域·边荒烽火与不朽王影》前线大营、战争物资与仙王级外围战力已全部就绪！');
      } else if (action === 'simulate_volume8_ready') {
        if (!isModEnabled(next, 'perfect_zhetian')) {
          toggleModPack(next, 'perfect_zhetian', true);
        }
        next.stage = 'immortal';
        next.spiritRoot.awakened = true;
        next.realmIndex = Math.max(next.realmIndex, 25);
        next.copper = Math.max(next.copper, 800_000_000);
        next.cultivationXp = Math.max(next.cultivationXp, 12_000_000_000);
        next.baseAttributes = {
          strength: Math.max(next.baseAttributes.strength, 65_000_000),
          constitution: Math.max(next.baseAttributes.constitution, 65_000_000),
          agility: Math.max(next.baseAttributes.agility, 55_000_000),
          boneRoot: Math.max(next.baseAttributes.boneRoot, 50_000_000),
          comprehension: Math.max(next.baseAttributes.comprehension, 48_000_000),
        };
        next.skills.mining.level = Math.max(next.skills.mining.level, 66);
        next.skills.herbalism.level = Math.max(next.skills.herbalism.level, 66);
        next.skills.hunting.level = Math.max(next.skills.hunting.level, 66);
        next.skills.fishing.level = Math.max(next.skills.fishing.level, 66);
        next.skills.forging.level = Math.max(next.skills.forging.level, 60);
        next.skills.alchemy.level = Math.max(next.skills.alchemy.level, 60);
        next.skills.pillRefining.level = Math.max(next.skills.pillRefining.level, 60);
        next.skills.artifactForging.level = Math.max(next.skills.artifactForging.level, 60);
        for (const f of [
          'flag_v1_kunpeng_qualified',
          'flag_v2_kunpeng_trial_cleared',
          'flag_v2_ten_fiends_qualified',
          'flag_r3_xuan_cleared',
          'flag_v3_eight_regions_cleared',
          'flag_v4_upper_realm_entered',
          'flag_v4_xiangu_l1_cleared',
          'flag_v4_xiangu_l2_cleared',
          'flag_v4_xiangu_l3_cleared',
          'flag_v4_xiangu_l4_cleared',
          'flag_v5_entered',
          'flag_v5_imperial_pass_permit',
          'flag_v5_oic_route_found',
          'flag_v5_exotic_history_clue',
          'flag_v6_exotic_realm_unlocked',
          'flag_v6_exotic_border_reached',
          'flag_v6_royal_ancestral_surveyed',
          'flag_v6_imperial_archive_surveyed',
          'flag_v6_artifact_secret_stage7',
          'flag_v7_exotic_war_prelude',
          'flag_v7_campaign_completed',
          'flag_v8_sea_of_realms_prelude',
        ]) {
          if (!next.lore.plotFlags.includes(f)) next.lore.plotFlags.push(f);
        }
        enterUpperRealm(next);
        enterNineHeavens(next);
        qualifyForImperialPass(next);
        enterExoticRealmPrelude(next);
        if (next.exoticRealm) {
          next.exoticRealm.skyAbyssStep = 7;
          next.exoticRealm.stablePassageUnlocked = true;
          next.exoticRealm.artifactSecretStage = 7;
          next.exoticRealm.volume7PreludeUnlocked = true;
        }
        enterBorderWar(next);
        enterImmortalDomain(next);
        if (next.immortalDomain) {
          next.immortalDomain.immortalTokens = Math.max(next.immortalDomain.immortalTokens, 450);
          next.immortalDomain.burialTokens = Math.max(next.immortalDomain.burialTokens, 450);
        }
        // Grant Volume 8 Immortal Domain & Burial Ground resources for full 9-tab sandbox testing
        addItemToInventory(next, 'mat_v8_immortal_spirit_jade', 20);
        addItemToInventory(next, 'mat_v8_ancient_immortal_gold', 20);
        addItemToInventory(next, 'mat_v8_immortal_herb_dew', 20);
        addItemToInventory(next, 'mat_v8_law_crystal_shard', 25);
        addItemToInventory(next, 'mat_v8_artifact_fragment', 20);
        addItemToInventory(next, 'mat_v8_myriad_earth', 20);
        addItemToInventory(next, 'mat_v8_burial_crystal', 20);
        addItemToInventory(next, 'mat_v8_life_death_crystal', 20);
        addItemToInventory(next, 'mat_v8_samsara_fragment', 20);
        addItemToInventory(next, 'mat_v8_burial_bone_jade', 20);
        addItemToInventory(next, 'mat_v8_burial_essence', 20);
        addItemToInventory(next, 'mat_v8_memory_dust_crystal', 20);
        addItemToInventory(next, 'item_v8_array_teleporter_core', 4);
        addItemToInventory(next, 'item_v8_burial_lantern', 4);
        addItemToInventory(next, 'item_v8_longevity_relic_stele', 2);
        addItemToInventory(next, 'pill_v8_immortal_qi_harmonizer', 4);
        syncAllWorldLore(next);
        syncNineHeavensProgress(next);
        syncExoticRealmProgress(next);
        syncBorderWarProgress(next);
        syncImmortalDomainProgress(next);
        syncUnlockedMaps(next);
        const derivedReady = computeDerivedStats(next);
        next.currentHp = derivedReady.maxHp;
        next.currentQi = derivedReady.maxQi;
        showToast('沙盒：第八卷《仙域·葬土与长生古路》仙域/葬土物资、仙令葬令与高阶战力已全部就绪！');
      } else if (action === 'simulate_volume9_ready') {
        toggleModPack(next, 'perfect_zhetian', true);
        next.stage = 'immortal';
        next.realmIndex = Math.max(next.realmIndex, 27); // 仙王境：解锁全部界海航渡与堤坝外围权限
        next.level = Math.max(next.level, 260);
        next.copper = Math.max(next.copper, 50000000);
        next.spiritRoot.awakened = true;
        next.spiritRoot.spiritStones = Math.max(next.spiritRoot.spiritStones, 500000);
        next.cultivationXp = Math.max(next.cultivationXp, 500000000000);
        next.baseAttributes = {
          strength: Math.max(next.baseAttributes.strength, 65000000),
          constitution: Math.max(next.baseAttributes.constitution, 65000000),
          agility: Math.max(next.baseAttributes.agility, 65000000),
          boneRoot: Math.max(next.baseAttributes.boneRoot, 65000000),
          comprehension: Math.max(next.baseAttributes.comprehension, 65000000),
        };
        // Elevate old gathering & crafting skills so Old-System Revitalization & Guiding Palaces work cleanly
        for (const skId of ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing', 'cooking', 'forging', 'alchemy', 'pillRefining', 'artifactForging'] as SkillId[]) {
          if (next.skills[skId]) {
            next.skills[skId].level = Math.max(next.skills[skId].level, 75);
          }
        }
        for (const fl of ['flag_v8_immortal_entered', 'flag_v9_sea_of_realms_coords']) {
          if (!next.lore.plotFlags.includes(fl)) next.lore.plotFlags.push(fl);
        }
        enterImmortalDomain(next);
        if (next.immortalDomain) {
          next.immortalDomain.longevityRoadUnlocked = true;
          next.immortalDomain.longevityRoadStage = 5;
          next.immortalDomain.seaOfRealmsCoordsDiscovered = true;
          next.immortalDomain.lawLevels.time = Math.max(next.immortalDomain.lawLevels.time, 3);
          next.immortalDomain.lawLevels.space = Math.max(next.immortalDomain.lawLevels.space, 3);
          next.immortalDomain.lawLevels.life_death = Math.max(next.immortalDomain.lawLevels.life_death, 3);
          if (!next.immortalDomain.unlockedBurialImprints.includes('imprint_ten_thousand_earth')) {
            next.immortalDomain.unlockedBurialImprints.push('imprint_ten_thousand_earth');
          }
        }
        enterSeaOfRealms(next);
        if (next.seaOfRealms) {
          next.seaOfRealms.voyageMarks = Math.max(next.seaOfRealms.voyageMarks, 800);
          next.seaOfRealms.maxErosionExperienced = Math.max(next.seaOfRealms.maxErosionExperienced, 45);
          next.seaOfRealms.darkErosion = Math.max(next.seaOfRealms.darkErosion, 28);
        }
        // Grant Volume 9 core resources, craft supplies, and old-system ingredients
        addItemToInventory(next, 'mat_v9_sunken_gold', 25);
        addItemToInventory(next, 'mat_v9_time_shard', 25);
        addItemToInventory(next, 'mat_v9_space_shard', 25);
        addItemToInventory(next, 'mat_v9_dark_crystal', 25);
        addItemToInventory(next, 'mat_v9_world_origin_shard', 25);
        addItemToInventory(next, 'mat_v9_palace_remnant', 25);
        addItemToInventory(next, 'mat_v9_voyager_relic', 25);
        addItemToInventory(next, 'mat_v9_ancient_law_crystal', 25);
        addItemToInventory(next, 'item_v9_boat_repair_kit', 8);
        addItemToInventory(next, 'item_v9_palace_anchor_seal', 6);
        addItemToInventory(next, 'food_v9_voyage_ration', 8);
        addItemToInventory(next, 'food_v9_law_adapt_feast', 6);
        addItemToInventory(next, 'pill_v9_dark_purify_pill', 8);
        addItemToInventory(next, 'pill_v9_time_ward_pill', 6);
        addItemToInventory(next, 'ore_xuan_iron', 20);
        addItemToInventory(next, 'wood_ironwood', 20);
        addItemToInventory(next, 'mat_spirit_carp', 12);
        addItemToInventory(next, 'herb_immortal_medicine', 12);
        syncAllWorldLore(next);
        syncImmortalDomainProgress(next);
        syncSeaOfRealmsProgress(next);
        syncUnlockedMaps(next);
        const derivedV9 = computeDerivedStats(next);
        next.currentHp = derivedV9.maxHp;
        next.currentQi = derivedV9.maxQi;
        showToast('沙盒：第九卷《界海·万界沉浮》仙王境权限、筹备港、八大界海材料、古殿阵印与净心补给已全部就绪！');
      } else if (action === 'simulate_volume10_ready') {
        toggleModPack(next, 'perfect_zhetian', true);
        next.stage = 'immortal';
        next.realmIndex = Math.max(next.realmIndex, 27); // 仙王境：不强制立刻晋升准仙帝，优先深化七维仙王适应力
        next.level = Math.max(next.level, 300);
        next.copper = Math.max(next.copper, 120000000);
        next.spiritRoot.awakened = true;
        next.spiritRoot.spiritStones = Math.max(next.spiritRoot.spiritStones, 1200000);
        next.cultivationXp = Math.max(next.cultivationXp, 5000000000000);
        next.baseAttributes = {
          strength: Math.max(next.baseAttributes.strength, 95000000),
          constitution: Math.max(next.baseAttributes.constitution, 95000000),
          agility: Math.max(next.baseAttributes.agility, 95000000),
          boneRoot: Math.max(next.baseAttributes.boneRoot, 95000000),
          comprehension: Math.max(next.baseAttributes.comprehension, 95000000),
        };
        for (const skId of ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing', 'cooking', 'forging', 'alchemy', 'pillRefining', 'artifactForging'] as SkillId[]) {
          if (next.skills[skId]) {
            next.skills[skId].level = Math.max(next.skills[skId].level, 80);
          }
        }
        for (const fl of ['flag_v8_immortal_entered', 'flag_v9_sea_of_realms_coords', 'flag_v9_dam_overlook_done']) {
          if (!next.lore.plotFlags.includes(fl)) next.lore.plotFlags.push(fl);
        }
        enterImmortalDomain(next);
        if (next.immortalDomain) {
          next.immortalDomain.longevityRoadUnlocked = true;
          next.immortalDomain.longevityRoadStage = 5;
          next.immortalDomain.seaOfRealmsCoordsDiscovered = true;
          next.immortalDomain.lawLevels.time = Math.max(next.immortalDomain.lawLevels.time, 4);
          next.immortalDomain.lawLevels.space = Math.max(next.immortalDomain.lawLevels.space, 4);
          next.immortalDomain.lawLevels.life_death = Math.max(next.immortalDomain.lawLevels.life_death, 4);
          if (!next.immortalDomain.unlockedBurialImprints.includes('imprint_ten_thousand_earth')) {
            next.immortalDomain.unlockedBurialImprints.push('imprint_ten_thousand_earth');
          }
        }
        enterSeaOfRealms(next);
        if (next.seaOfRealms) {
          next.seaOfRealms.boat.crafted = true;
          next.seaOfRealms.boat.level = Math.max(next.seaOfRealms.boat.level, 3);
          next.seaOfRealms.boat.maxStability = Math.max(next.seaOfRealms.boat.maxStability, 180);
          next.seaOfRealms.boat.stability = Math.max(next.seaOfRealms.boat.stability, 180);
          next.seaOfRealms.boat.spatialAdapt = Math.max(next.seaOfRealms.boat.spatialAdapt, 85);
          next.seaOfRealms.boat.darkWard = Math.max(next.seaOfRealms.boat.darkWard, 85);
          next.seaOfRealms.boat.voyageRange = Math.max(next.seaOfRealms.boat.voyageRange, 5);
          for (const pId of ['palace_v9_azure_beacon', 'palace_v9_myriad_crossroad', 'palace_v9_dark_tainted_hall', 'palace_v9_frontier_watch']) {
            if (!next.seaOfRealms.repairedPalaces.includes(pId)) {
              next.seaOfRealms.repairedPalaces.push(pId);
            }
          }
          for (const rId of ['route_v9_harbor', 'route_v9_channel', 'route_v9_guiding_palace', 'route_v9_dam_frontier']) {
            if (next.seaOfRealms.routes[rId]) {
              next.seaOfRealms.routes[rId].status = 'stabilized';
              next.seaOfRealms.routes[rId].anchorStabilized = true;
            }
          }
          next.seaOfRealms.darkResearchStage = Math.max(next.seaOfRealms.darkResearchStage, 3);
          next.seaOfRealms.damOverlookSurveyed = true;
          next.seaOfRealms.damFarSideCoordsFound = true;
          next.seaOfRealms.darkErosion = 12;
          next.seaOfRealms.maxErosionExperienced = Math.max(next.seaOfRealms.maxErosionExperienced, 55);
          next.seaOfRealms.voyageMarks = Math.max(next.seaOfRealms.voyageMarks, 1200);
        }
        enterVolume10Prelude(next);
        if (next.ultimateAncientLand) {
          next.ultimateAncientLand.ancientSeals = Math.max(next.ultimateAncientLand.ancientSeals, 1200);
        }
        // Grant Volume 10 core materials, craft tools, purification supplies & old-system materials
        addItemToInventory(next, 'mat_v10_ultimate_gold', 30);
        addItemToInventory(next, 'mat_v10_seal_array_mat', 30);
        addItemToInventory(next, 'mat_v10_ancient_corpse_shard', 30);
        addItemToInventory(next, 'mat_v10_dark_origin_sample', 30);
        addItemToInventory(next, 'mat_v10_palace_core_shard', 30);
        addItemToInventory(next, 'mat_v10_time_law_shard', 30);
        addItemToInventory(next, 'mat_v10_origin_bone_shard', 30);
        addItemToInventory(next, 'mat_v10_emperor_rune_crystal', 30);
        addItemToInventory(next, 'item_v10_anchor_array_plate', 15);
        addItemToInventory(next, 'item_v10_corpse_relic_analyzer', 10);
        addItemToInventory(next, 'food_v10_dam_soul_broth', 15);
        addItemToInventory(next, 'food_v10_dark_resist_feast', 10);
        addItemToInventory(next, 'pill_v10_soul_ward_elixir', 15);
        addItemToInventory(next, 'pill_v10_law_calm_pill', 10);
        addItemToInventory(next, 'pill_v9_dark_purify_pill', 10);
        addItemToInventory(next, 'food_v9_voyage_ration', 10);
        addItemToInventory(next, 'ore_xuan_iron', 25);
        addItemToInventory(next, 'wood_ironwood', 25);
        addItemToInventory(next, 'ore_immortal_gold', 25);
        addItemToInventory(next, 'herb_immortal_medicine', 20);
        syncAllWorldLore(next);
        syncImmortalDomainProgress(next);
        syncSeaOfRealmsProgress(next);
        syncUltimateAncientLandProgress(next);
        syncUnlockedMaps(next);
        const derivedV10 = computeDerivedStats(next);
        next.currentHp = derivedV10.maxHp;
        next.currentQi = derivedV10.maxQi;
        showToast('沙盒：第十卷《堤坝彼岸·终极古地》跨坝前置、八大核心材料、阵盘、解析仪与镇魂补给已全部就绪！');
      } else if (action === 'simulate_volume11_ready') {
        toggleModPack(next, 'perfect_zhetian', true);
        next.stage = 'immortal';
        next.realmIndex = Math.max(next.realmIndex, 27); // 仙王境
        next.level = Math.max(next.level, 320);
        next.copper = Math.max(next.copper, 500000000);
        next.spiritRoot.awakened = true;
        next.spiritRoot.spiritStones = Math.max(next.spiritRoot.spiritStones, 5000000);
        next.cultivationXp = Math.max(next.cultivationXp, 1e13);
        next.baseAttributes = {
          strength: Math.max(next.baseAttributes.strength, 140000000),
          constitution: Math.max(next.baseAttributes.constitution, 140000000),
          agility: Math.max(next.baseAttributes.agility, 140000000),
          boneRoot: Math.max(next.baseAttributes.boneRoot, 140000000),
          comprehension: Math.max(next.baseAttributes.comprehension, 140000000),
        };
        for (const skId of ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing', 'cooking', 'forging', 'alchemy', 'pillRefining', 'artifactForging'] as SkillId[]) {
          if (next.skills[skId]) {
            next.skills[skId].level = Math.max(next.skills[skId].level, 95);
          }
        }
        for (const fl of [
          'flag_v8_immortal_entered',
          'flag_v9_sea_of_realms_coords',
          'flag_v9_dam_overlook_done',
          'flag_v11_above_heavens_coords',
        ]) {
          if (!next.lore.plotFlags.includes(fl)) next.lore.plotFlags.push(fl);
        }
        enterAboveHeavens(next);
        if (next.aboveHeavens) {
          next.aboveHeavens.v11SourceEssence = Math.max(next.aboveHeavens.v11SourceEssence, 1500);
        }
        addItemToInventory(next, 'mat_v11_pure_jade_ash', 40);
        addItemToInventory(next, 'mat_v11_sky_gold_grain', 40);
        addItemToInventory(next, 'mat_v11_weird_mist_crystal', 40);
        addItemToInventory(next, 'mat_v11_origin_rune_plate', 40);
        addItemToInventory(next, 'mat_v11_seal_core_shard', 30);
        addItemToInventory(next, 'pill_v11_clear_source_dew', 20);
        addItemToInventory(next, 'food_v11_jade_hearth_broth', 20);
        addItemToInventory(next, 'eq_v11_jade_source_crown', 1);
        addItemToInventory(next, 'eq_v11_pure_source_robe', 1);
        addItemToInventory(next, 'eq_v11_seal_origin_sword', 1);
        syncAllWorldLore(next);
        syncUnlockedMaps(next);
        const derivedV11 = computeDerivedStats(next);
        next.currentHp = derivedV11.maxHp;
        next.currentQi = derivedV11.maxQi;
        showToast('沙盒：第十一卷《上苍之上·诡异源头》白玉锚界台、仙王样本 A 战力、全套上苍材料与破诡装备已就绪！');
      } else if (action === 'grant_test_resources') {
        next.copper += 500000;
        next.spiritRoot.spiritStones += 500;
        next.cultivationXp += 1000000;
        addItemToInventory(next, 'mat_wilderness_bone', 10);
        addItemToInventory(next, 'herb_baiduan_elixir', 10);
        addItemToInventory(next, 'item_baiduan_token', 2);
        addItemToInventory(next, 'item_kunpeng_feather', 8);
        addItemToInventory(next, 'mat_kunpeng_essence', 6);
        showToast('沙盒：已发放调试铜钱、灵石、修为与第一、二卷材料。');
      } else if (action === 'sync_all') {
        syncAllWorldLore(next);
        syncTenFiendsProgress(next);
        syncNineHeavensProgress(next);
        syncExoticRealmProgress(next);
        syncBorderWarProgress(next);
        syncImmortalDomainProgress(next);
        syncSeaOfRealmsProgress(next);
        syncUltimateAncientLandProgress(next);
        syncUnlockedMaps(next);
        showToast('沙盒：已完成古史、十凶传承、边荒战局、仙域葬土、界海沉浮、终极古地与地图状态同步。');
      }
    latestStateRef.current = next;
    setGameState(next);
    soundEngine.playClick();
  };

  const pzModEnabled = isModEnabled(gameState, 'perfect_zhetian');
  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (MOD_ONLY_TABS.has(item.id)) {
      if (!pzModEnabled) return false;
      if (GATED_MOD_VOLUME_TABS.has(item.id as GatedModVolumeTabId)) {
        return isModVolumeMenuUnlocked(gameState, item.id as GatedModVolumeTabId);
      }
      return true;
    }
    if (item.id === 'dev') return Boolean(gameState.devModeUnlocked);
    return true;
  });

  const visibleQuestIds = new Set(getVisibleQuests(gameState).map((q) => q.id));
  const completedQuestCount = Object.values(gameState.quests).filter(
    (q) => q.status === 'completed' && visibleQuestIds.has(q.questId)
  ).length;
  const explorableClueCount = pzModEnabled
    ? getAvailableVisibleClues(gameState).filter((c) => c.canExplore).length
    : 0;

  return (
    <div className="min-h-screen lg:h-screen w-full max-w-full overflow-x-hidden bg-[#0C0E12] text-[#ECE6D9] ink-grain flex flex-col lg:grid lg:grid-cols-[216px_1fr_312px] lg:overflow-hidden">
      {/* Mobile Top Compact Status Bar (<= 56px, well within 15% mobile cap) */}
      <div className="lg:hidden sticky top-0 z-30 h-13 px-3 bg-[#11141A] border-b border-[#C9A96E]/20 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div
            data-testid="mobile-header-realm"
            className="font-serif-title text-sm font-bold text-[#E2C896] truncate"
          >
            {activeSlotId ? `[档${getSaveSlotIndex(activeSlotId)}] ` : ''}
            {gameState.playerName} · {effectiveRealm.isR29V12Active ? effectiveRealm.fullName : currentRealm.majorName}
          </div>
          <div className="font-num text-[11px] text-[#A8A090]">
            HP {formatCompactCn(Math.round(gameState.currentHp))}/{formatCompactCn(stats.maxHp)} · 铜 {formatCompactCn(gameState.copper)} · <span data-testid="mobile-version-badge">{APP_VERSION_LABEL}</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCycleSpeed}
            aria-label={`切换游戏倍速，当前 ${currentSpeed}X`}
            className={`font-num px-2 py-1.5 text-xs border rounded-xs whitespace-nowrap cursor-pointer ${
              currentSpeed > 1
                ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                : 'border-[#C9A96E]/35 text-[#E2C896]'
            }`}
          >
            {currentSpeed}X
          </button>
          <button
            type="button"
            onClick={() => setMobileLogOpen((v) => !v)}
            className="px-2.5 py-1.5 text-xs border border-[#E8E2D5]/15 text-[#D6CEBE] rounded-xs whitespace-nowrap"
          >
            战报
          </button>
          <button
            type="button"
            onClick={() => setShellState('paused')}
            aria-label="暂停菜单"
            className="px-2.5 py-1.5 text-xs border border-[#C9A96E]/35 text-[#E2C896] rounded-xs whitespace-nowrap"
          >
            暂停
          </button>
        </div>
      </div>

      {/* Left Navigation Rail (Desktop) */}
      <nav
        aria-label="主功能导航"
        className="hidden lg:flex flex-col h-full bg-[#11141A] border-r border-[#C9A96E]/15 overflow-y-auto"
      >
        <div className="px-4 py-4 border-b border-[#E8E2D5]/8">
          <div className="flex items-center justify-between gap-2">
            <div className="font-serif-title text-lg font-bold tracking-wider text-[#E2C896] flex items-baseline gap-1.5">
              <span>武道长生录</span>
              <span data-testid="app-version-badge" className="text-[10px] font-num font-normal text-[#8E8677]">{APP_VERSION_LABEL}</span>
            </div>
            {activeSlotId && (
              <span
                data-testid="active-slot-badge"
                className="px-1.5 py-0.5 text-[10px] font-num bg-[#1D222C] border border-[#C9A96E]/35 text-[#E2C896] rounded-xs whitespace-nowrap"
              >
                存档 {getSaveSlotIndex(activeSlotId)}
              </span>
            )}
          </div>
          <div className="text-[11px] text-[#8E8677] mt-0.5">
            {gameState.stage === 'immortal' ? '五行修仙界' : '凡人武侠界'} ·{' '}
            <span className="font-num">战力 {formatCompactCn(stats.combatPower)}</span>
          </div>
          {gameState.combatBuild?.activeTitle && (
            <div className="text-[11px] text-[#7EC8A7] mt-1 truncate">
              称号：{gameState.combatBuild.activeTitle}
            </div>
          )}
        </div>

        <div className="flex-1 py-2 px-2 space-y-0.5">
          {visibleNavItems.map((item) => {
            const active = activeTab === item.id;
            const badgeText =
              item.id === 'quests' && completedQuestCount > 0
                ? `${completedQuestCount}`
                : item.id === 'chronicle' && explorableClueCount > 0
                  ? `${explorableClueCount}`
                  : item.id === 'home' && gameState.unspentAttrPoints > 0
                    ? `+${formatCompactCn(gameState.unspentAttrPoints)}`
                    : null;

            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(item.id);
                  soundEngine.playClick();
                }}
                className={`w-full px-3 py-2 text-left text-sm rounded-xs flex items-center justify-between transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1D222C] text-[#E2C896] font-semibold'
                    : 'text-[#BDB5A5] hover:bg-[#171B23] hover:text-[#F5EFE3]'
                }`}
              >
                <span>{item.label}</span>
                {badgeText && (
                  <span className="font-num text-[11px] text-[#67B996] font-semibold">
                    {badgeText}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Quiet Utility Footer inside Nav Rail */}
        <div className="p-3 border-t border-[#E8E2D5]/8 flex items-center justify-between text-xs text-[#8E8677]">
          <button
            type="button"
            onClick={() =>
              handleUpdateSettings({ soundEnabled: !gameState.settings.soundEnabled })
            }
            className="hover:text-[#E2C896] cursor-pointer"
          >
            音效：{gameState.settings.soundEnabled ? '开' : '关'}
          </button>
          <button
            type="button"
            onClick={() => setShellState('paused')}
            className="hover:text-[#E2C896] cursor-pointer"
          >
            暂停 (Esc)
          </button>
        </div>
      </nav>

      {/* Center Primary Workspace */}
      <main className="flex-1 min-w-0 lg:h-full lg:overflow-y-auto px-4 sm:px-6 lg:px-8 py-5 pb-20 lg:pb-8">
        {terminalPersistStatus && !terminalPersistStatus.persisted && (
          <div
            data-testid="terminal-persist-failure-banner"
            className="mb-4 p-3.5 bg-[#321214] border border-[#E06C6C]/80 text-xs text-[#FFD6D6] rounded-xs space-y-2"
          >
            <div className="font-semibold text-[#FFEBEB]">
              【终局持久化失败警告】已触发第十二卷【永寂堕化】并冻结内存全局只读，但本地存储写入失败（{terminalPersistStatus.errorReason ?? '存储不可写'}）
            </div>
            <p className="text-[#F4BDBD]">
              在成功落盘或导出前请勿直接关闭页面！游戏进度推进已停止，您可以立即重试写入终局锁，或紧急导出当前加密存档：
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                data-testid="retry-terminal-persist-btn"
                onClick={() => {
                  const retryNow = Date.now();
                  const retryRes = persistIfFormal(latestStateRef.current, {
                    syncReactState: false,
                    now: retryNow,
                  });
                  if (retryRes.ok) {
                    const committed = {
                      ...latestStateRef.current,
                      lastSavedAt: retryRes.updatedLastSavedAt,
                    };
                    latestStateRef.current = committed;
                    setGameState(committed);
                    saveLoadStatusRef.current = 'TERMINAL_LOCKED_WITH_STATE';
                    setSaveLoadStatus('TERMINAL_LOCKED_WITH_STATE');
                    setTerminalPersistStatus({
                      slotId: activeSlotIdRef.current,
                      saveId: committed.saveId,
                      persisted: true,
                    });
                    refreshSlotsSnapshot();
                    showToast('终局锁已成功补写入本地存档槽位！');
                  } else {
                    setTerminalPersistStatus((prev) =>
                      prev ? { ...prev, persisted: false, errorReason: retryRes.reason } : prev
                    );
                    showToast(`终局持久化重试仍失败：${retryRes.reason ?? '未知错误'}`);
                  }
                }}
                className="px-3 py-1.5 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold rounded-xs cursor-pointer"
              >
                立即重试写入终局锁
              </button>
              <button
                type="button"
                data-testid="emergency-export-terminal-btn"
                onClick={() => {
                  try {
                    const token = exportEncryptedSave(latestStateRef.current, Date.now());
                    if (navigator.clipboard?.writeText) {
                      navigator.clipboard.writeText(token).catch(() => {});
                    }
                    showToast(`已紧急导出当前加密存档码（${token.length} 字符，已尝试复制至剪贴板）。`);
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : '紧急导出失败');
                  }
                }}
                className="px-3 py-1.5 border border-[#FFD6D6]/45 text-[#FFEBEB] rounded-xs cursor-pointer"
              >
                紧急导出加密存档
              </button>
            </div>
          </div>
        )}

        {(saveLoadStatus === 'TERMINAL_LOCKED_WITH_STATE' ||
          !checkGlobalSaveWriteAccess(
            gameState,
            Math.max(
              gameState.lastSavedAt || 0,
              gameState.createdAt || 0,
              gameState.volume12?.badEndingEvidence?.triggeredAt || 0,
              1
            ),
            '界面状态'
          ).allowed) && (
          <div
            data-testid="global-readonly-terminal-banner"
            className="mb-4 p-3.5 bg-[#261417] border border-[#D46B6B]/65 text-xs text-[#F5C6C6] rounded-xs flex flex-wrap items-center justify-between gap-2"
          >
            <div>
              <strong>当前存档已处于全局只读终局/隔离态</strong> · V1–V12 全部进度推进与奖励结算已锁定停止，可正常查看统计与导出存档，或切换/新建其他独立槽位。
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="px-2.5 py-1 border border-[#C9A96E]/45 text-[#E2C896] rounded-xs cursor-pointer"
              >
                前往导出存档
              </button>
              <button
                type="button"
                onClick={() => {
                  const prevSlot = activeSlotIdRef.current;
                  deactivateSlotSession();
                  refreshSlotsSnapshot();
                  if (prevSlot) setSelectedSlotId(prevSlot);
                  setActiveTab('home');
                  setShellState('title');
                }}
                className="px-2.5 py-1 bg-[#C9A96E] text-[#111317] font-semibold rounded-xs cursor-pointer"
              >
                切换/新建其他槽位
              </button>
            </div>
          </div>
        )}

        {isSandboxMode && (
          <div className="mb-4 px-4 py-2.5 bg-[#2A191B] border border-[#B84A39]/60 text-xs text-[#F3B5AB] rounded-xs flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>开发沙盒隔离模式已开启</strong> · 所有调试操作仅在内存生效，绝不会覆盖正式存档。
            </span>
            <button
              type="button"
              onClick={handleExitSandbox}
              className="px-3 py-1 bg-[#B84A39] hover:bg-[#CA5947] text-[#F5EFE3] font-semibold rounded-xs cursor-pointer"
            >
              退出沙盒并恢复正式存档
            </button>
          </div>
        )}

        {toast && (
          <div
            role="status"
            className="mb-4 px-4 py-2.5 bg-[#1B2320] border border-[#4C9A7A]/50 text-xs text-[#7EC8A7] rounded-xs"
          >
            {toast}
          </div>
        )}

        {activeTab === 'home' && (
          <OverviewCharacterView
            state={gameState}
            stats={stats}
            onAllocateAttr={handleAllocateAttr}
            onNavigate={(t) => setActiveTab(t as NavTab)}
            onStartCultivate={handleStartCultivate}
            onClaimQuest={handleClaimQuest}
            onGoToQuest={handleGoToQuest}
            onEquipTitle={handleEquipTitle}
          />
        )}

        {activeTab === 'map' && (
          <WorldMapView
            state={gameState}
            stats={stats}
            preferredNpcId={preferredNpcId}
            onTravelMap={handleTravelMap}
            onStartCombat={handleStartCombat}
            onBuyShopItem={handleBuyShopItem}
            onRestSafeZone={() => {
              mutateGame((d) => restAtSafeZone(d));
              showToast('调息完成，气血与内力已恢复至满值。');
            }}
            onAcceptQuest={handleAcceptQuest}
            onClaimQuest={handleClaimQuest}
            onGoToQuest={handleGoToQuest}
            onStartGather={handleStartGather}
            onExploreClue={handleExploreClue}
            onInteractCharacter={handleInteractCharacter}
            onStartCharacterVisitQuest={handleStartCharacterVisitQuest}
            onClaimCharacterVisitQuest={handleClaimCharacterVisitQuest}
            onOpenExploration={(mapId) => {
              setPreferredExplorationMapId(mapId);
              setActiveTab('exploration');
            }}
            onNpcExplorationAction={handleNpcExplorationAction}
            onTalkQuestNpc={handleTalkQuestNpc}
            onStartTimedExploration={handleStartTimedExploration}
            onOpenVolume12={() => setActiveTab('volume12')}
          />
        )}

        {activeTab === 'exploration' && pzModEnabled && (
          <ExplorationView
            state={gameState}
            initialMapId={preferredExplorationMapId}
            onAcceptQuest={handleAcceptQuest}
            onClaimQuest={handleClaimQuest}
            onClaimC03Pending={() => {
              mutateGame((d) => {
                const res = claimPendingV12C03Rewards(d);
                persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playClick();
            }}
            onClaimC04Pending={(sourceId) => {
              mutateGame((d) => {
                const res = claimPendingV12C04Rewards(d, undefined, sourceId);
                persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playClick();
            }}
            onCancelSurvey={handleStopActivity}
            onInvestigateNode={handleInvestigateNode}
            onStartTimedExploration={handleStartTimedExploration}
            onSubmitPuzzle={handleSubmitPuzzle}
            onRevealPuzzleHint={handleRevealPuzzleHint}
            onSecretRealmEncounter={handleSecretRealmEncounter}
            onStartAgilityTrial={handleStartAgilityTrial}
            onSubmitAgilityWave={handleSubmitAgilityWave}
            onAdvanceKunpengStage={handleAdvanceKunpengStage}
            onNavigateToCombat={(mapId, monsterId) => {
              handleTravelMap(mapId);
              if (monsterId) {
                handleStartCombat(mapId, monsterId, monsterId !== 'sparring_young_shihao');
              } else {
                setActiveTab('combat');
              }
            }}
            onNavigateToMap={(mapId, npcId) => {
              handleTravelMap(mapId);
              setPreferredNpcId(npcId ?? null);
              setActiveTab('map');
            }}
            onNavigateToSkill={(skillId) => {
              setPreferredSkillId(skillId);
              setActiveTab('skills');
            }}
            onNavigateToChronicle={(subTab) => {
              if (subTab) {
                setPreferredChronicleSubTab(subTab);
              }
              setActiveTab('chronicle');
            }}
            onNavigateToQuests={() => {
              setActiveTab('quests');
            }}
            onNavigateToAboveHeavens={() => {
              setActiveTab('aboveHeavens');
            }}
            onNavigateToVolume12={() => {
              setActiveTab('volume12');
            }}
          />
        )}

        {activeTab === 'virtualGodRealm' && pzModEnabled && (
          <VirtualGodRealmView
            state={gameState}
            onEnterVirtualGodRealm={handleEnterVirtualGodRealm}
            onRestSpirit={handleRestVirtualGodSpirit}
            onRunTrial={handleRunVirtualGodTrial}
            onChallengeRival={handleChallengeGeniusRival}
            onLeaveRealmRecord={handleLeaveRealmRecord}
            onChallengeRealmRecord={handleChallengeRealmRecord}
            onRunKunpengDrill={handleRunKunpengDrill}
            onPurchaseShopItem={handlePurchaseVgrShopItem}
            onNavigateToExploration={() => {
              setPreferredExplorationMapId('region_huang');
              setActiveTab('exploration');
            }}
          />
        )}

        {activeTab === 'upperRealm' && pzModEnabled && (
          <UpperRealmView
            state={gameState}
            onEnterUpperRealm={() =>
              mutateGame((d) => {
                const res = enterUpperRealm(d);
                showToast(res.message);
              })
            }
            onTravelMap={(mapId) => {
              handleTravelMap(mapId);
              setActiveTab('map');
            }}
            onOpenExplorationMap={(mapId) => {
              setPreferredExplorationMapId(mapId);
              setActiveTab('exploration');
            }}
            onEnrollAcademy={() =>
              mutateGame((d) => {
                const res = enrollCelestialAcademy(d);
                showToast(res.message);
              })
            }
            onSelectMentor={(mentorId) =>
              mutateGame((d) => {
                const res = selectAcademyMentor(d, mentorId);
                showToast(res.message);
              })
            }
            onVisitAcademyZone={(zoneId) =>
              mutateGame((d) => {
                const res = visitAcademyZone(d, zoneId);
                showToast(res.message);
              })
            }
            onCompleteAcademyQuest={(questId) =>
              mutateGame((d) => {
                const res = completeAcademyQuest(d, questId);
                showToast(res.message);
              })
            }
            onBuyAcademyShop={(shopId) =>
              mutateGame((d) => {
                const res = purchaseAcademyShopItem(d, shopId);
                showToast(res.message);
              })
            }
            onChallengeAcademyRank={() =>
              mutateGame((d) => {
                const res = challengeAcademyRanking(d);
                showToast(res.message);
              })
            }
            onCompleteCommission={(commissionId) =>
              mutateGame((d) => {
                const res = completeFactionCommission(d, commissionId);
                showToast(res.message);
              })
            }
            onMakeDiplomaticChoice={(choiceId, optionId) =>
              mutateGame((d) => {
                const res = makeFactionDiplomaticChoice(d, choiceId, optionId);
                showToast(res.message);
              })
            }
            onBuyFactionShop={(shopId) =>
              mutateGame((d) => {
                const res = purchaseFactionShopItem(d, shopId);
                showToast(res.message);
              })
            }
            onRunCompetition={(eventId, answerOptionId) =>
              mutateGame((d) => {
                const res = runGeniusCompetitionEvent(d, eventId, answerOptionId);
                showToast(res.message);
              })
            }
            onYuechanQingyiAction={(stance) =>
              mutateGame((d) => {
                const res = triggerYuechanQingyiInteraction(d, stance);
                showToast(res.message);
              })
            }
            onAdvanceSkyHornAnt={() =>
              mutateGame((d) => {
                const res = advanceSkyHornAntTrial(d);
                showToast(res.message);
              })
            }
            onRecordCaoClue={(clueId) =>
              mutateGame((d) => {
                const res = recordCaoYushengClue(d, clueId);
                showToast(res.message);
              })
            }
          />
        )}

        {activeTab === 'nineHeavens' && pzModEnabled && (
          <NineHeavensView
            state={gameState}
            onEnterNineHeavens={() =>
              mutateGame((d) => {
                const res = enterNineHeavens(d);
                showToast(res.message);
              })
            }
            onTravelMap={(mapId) => {
              handleTravelMap(mapId);
              setActiveTab('map');
            }}
            onOpenExplorationMap={(mapId) => {
              setPreferredExplorationMapId(mapId);
              setActiveTab('exploration');
            }}
            onRemnantAction={(clanId: string, actionId: RemnantClanActionId) =>
              mutateGame((d) => {
                const res = performRemnantClanAction(d, clanId, actionId);
                showToast(res.message);
              })
            }
            onRemnantDialogue={(clanId: string, choiceId: string) =>
              mutateGame((d) => {
                const res = chooseRemnantStanceDialogue(d, clanId, choiceId);
                showToast(res.message);
              })
            }
            onRepairFormation={(formationId: string) =>
              mutateGame((d) => {
                const res = repairAncientFormation(d, formationId);
                showToast(res.message);
              })
            }
            onQualifyImperialPass={() =>
              mutateGame((d) => {
                const res = qualifyForImperialPass(d);
                showToast(res.message);
              })
            }
            onVisitCitadelZone={(zoneId: string) =>
              mutateGame((d) => {
                const res = visitImperialPassZone(d, zoneId);
                showToast(res.message);
              })
            }
            onBuyImperialShop={(shopItemId: string) =>
              mutateGame((d) => {
                const res = purchaseImperialPassShopItem(d, shopItemId);
                showToast(res.message);
              })
            }
            onRunCampaign={(campaignId: string, tactic: BorderlandTacticId) =>
              mutateGame((d) => {
                const res = runBorderlandCampaign(d, campaignId, tactic);
                showToast(res.message);
              })
            }
            onAdvanceOicStage={() =>
              mutateGame((d) => {
                const res = advanceOriginalImperialCityStage(d);
                showToast(res.message);
              })
            }
            onInteractMeng={() =>
              mutateGame((d) => {
                const res = interactMengTianzhengGuidance(d);
                showToast(res.message);
              })
            }
            onInteractShiHao={() =>
              mutateGame((d) => {
                const res = interactShiHaoBorderland(d);
                showToast(res.message);
              })
            }
            onProbeExoticKing={(king: 'anlan' | 'yutuo') => {
              mutateGame((d) => {
                const res = probeVolume5ExoticKing(d, king);
                persistIfFormal(d);
                showToast(res.message);
                if (res.pressureEncounter) setAuraPressure(res.pressureEncounter);
              });
              soundEngine.playClick();
            }}
          />
        )}

        {activeTab === 'exoticRealm' && pzModEnabled && (
          <ExoticRealmView
            state={gameState}
            onEnterExoticPrelude={() =>
              mutateGame((d) => {
                const res = enterExoticRealmPrelude(d);
                showToast(res.message);
              })
            }
            onAdvanceSkyAbyssStep={() =>
              mutateGame((d) => {
                const res = advanceSkyAbyssStep(d);
                showToast(res.message);
              })
            }
            onStabilizeChannel={() =>
              mutateGame((d) => {
                const res = stabilizeSkyAbyssChannel(d);
                showToast(res.message);
              })
            }
            onTravelAcrossAbyss={(dest) =>
              mutateGame((d) => {
                const res = travelAcrossSkyAbyss(d, dest);
                showToast(res.message);
              })
            }
            onTravelMap={(mapId) => {
              handleTravelMap(mapId);
              setActiveTab('map');
            }}
            onOpenExplorationMap={(mapId) => {
              setPreferredExplorationMapId(mapId);
              setActiveTab('exploration');
            }}
            onRunDualRouteOp={(opId: string, mode: ExoticApproachMode) =>
              mutateGame((d) => {
                const res = runExoticDualRouteOperation(d, opId, mode);
                showToast(res.message);
              })
            }
            onReduceAlert={(method) =>
              mutateGame((d) => {
                const res = reduceExoticAlert(d, method);
                showToast(res.message);
              })
            }
            onExploreRoyalSite={(siteId: string) =>
              mutateGame((d) => {
                const res = exploreRoyalAncestralSite(d, siteId);
                showToast(res.message);
              })
            }
            onExploreImperialDossier={(dossierId: string) =>
              mutateGame((d) => {
                const res = exploreImperialArchiveOuter(d, dossierId);
                showToast(res.message);
              })
            }
            onAdvanceKingReveal={(king: 'anlan' | 'yutuo') =>
              mutateGame((d) => {
                const res = advanceImmortalKingReveal(d, king);
                showToast(res.message);
              })
            }
            onObserveKingImprint={(king: 'anlan' | 'yutuo') => {
              mutateGame((d) => {
                const res = observeImmortalKingImprint(d, king);
                persistIfFormal(d);
                showToast(res.message);
                if (res.pressureEncounter) setAuraPressure(res.pressureEncounter);
              });
              soundEngine.playClick();
            }}
            onAdvanceArtifactSecret={() =>
              mutateGame((d) => {
                const res = advanceExoticArtifactSecretStage(d);
                showToast(res.message);
              })
            }
            onBuyExoticShop={(shopItemId: string) =>
              mutateGame((d) => {
                const res = purchaseExoticExchangeItem(d, shopItemId);
                showToast(res.message);
              })
            }
          />
        )}

        {activeTab === 'borderWar' && pzModEnabled && (
          <BorderWarView
            state={gameState}
            onEnterBorderWar={() =>
              mutateGame((d) => {
                const res = enterBorderWar(d);
                showToast(res.message);
              })
            }
            onAdvanceChapter={() =>
              mutateGame((d) => {
                const res = advanceWarChapter(d);
                showToast(res.message);
              })
            }
            onExecuteMission={(missionId: string, approach: WarTacticalApproach) =>
              mutateGame((d) => {
                const res = executeWarMission(d, missionId, approach);
                showToast(res.message);
              })
            }
            onRecoveryAction={(action) =>
              mutateGame((d) => {
                const res = performWarRecoveryAction(d, action);
                showToast(res.message);
              })
            }
            onRepairFormation={(formationId: string) =>
              mutateGame((d) => {
                const res = repairWarFormation(d, formationId);
                showToast(res.message);
              })
            }
            onRespondCrisis={(crisisId: string, choiceId: string) =>
              mutateGame((d) => {
                const res = respondToWarCrisis(d, crisisId, choiceId);
                showToast(res.message);
              })
            }
            onAdvanceSinProvince={() =>
              mutateGame((d) => {
                const res = advanceSinProvinceEvent(d);
                showToast(res.message);
              })
            }
            onAdvanceLegendArc={(arcId: string) =>
              mutateGame((d) => {
                const res = advanceWarLegendArc(d, arcId);
                showToast(res.message);
              })
            }
            onConfirmKingIdentity={(king: 'anlan' | 'yutuo') => {
              mutateGame((d) => {
                const res = confirmImmortalKingTrueIdentity(d, king);
                persistIfFormal(d);
                showToast(res.message);
                if (res.pressureEncounter) setAuraPressure(res.pressureEncounter);
              });
              soundEngine.playClick();
            }}
            onRunImprintTrial={(imprintId, modeId) =>
              mutateGame((d) => {
                const res = runImmortalKingImprintTrial(d, imprintId, modeId);
                showToast(res.message);
              })
            }
            onBuyWarShop={(shopItemId: string) =>
              mutateGame((d) => {
                const res = purchaseWarExchangeItem(d, shopItemId);
                showToast(res.message);
              })
            }
            onTravelMap={(mapId) => {
              handleTravelMap(mapId);
              setActiveTab('map');
            }}
            onOpenExplorationMap={(mapId) => {
              setPreferredExplorationMapId(mapId);
              setActiveTab('exploration');
            }}
          />
        )}

        {activeTab === 'immortalDomain' && pzModEnabled && (
          <ImmortalDomainView
            state={gameState}
            onEnterImmortalDomain={() =>
              mutateGame((d) => {
                const res = enterImmortalDomain(d);
                showToast(res.message);
              })
            }
            onEnterBurialBranch={() =>
              mutateGame((d) => {
                const res = enterBurialGroundBranch(d);
                showToast(res.message);
              })
            }
            onAdvanceChapter={() =>
              mutateGame((d) => {
                const res = advanceImmortalChapter(d);
                showToast(res.message);
              })
            }
            onStudyLaw={(lawId: ImmortalLawId) =>
              mutateGame((d) => {
                const res = studyImmortalLaw(d, lawId);
                showToast(res.message);
              })
            }
            onToggleBurialImprint={(imprintId: BurialImprintId) =>
              mutateGame((d) => {
                const res = unlockOrToggleBurialImprint(d, imprintId);
                showToast(res.message);
              })
            }
            onAdvanceArtifact={(artifactId: string) =>
              mutateGame((d) => {
                const res = advanceImmortalArtifactStage(d, artifactId);
                showToast(res.message);
              })
            }
            onPerformCommission={(factionId: ImmortalFactionId) =>
              mutateGame((d) => {
                const res = performImmortalFactionCommission(d, factionId);
                showToast(res.message);
              })
            }
            onBuyShopItem={(shopItemId: string) =>
              mutateGame((d) => {
                const res = purchaseImmortalDomainShopItem(d, shopItemId);
                showToast(res.message);
              })
            }
            onRunTrial={(trialId: string) =>
              mutateGame((d) => {
                const res = runImmortalDomainTrial(d, trialId);
                showToast(res.message);
              })
            }
            onObserveProjection={(projectionId) => {
              mutateGame((d) => {
                const res = observeImmortalKingProjection(d, projectionId);
                persistIfFormal(d);
                showToast(res.message);
                if (res.pressureEncounter) setAuraPressure(res.pressureEncounter);
              });
              soundEngine.playClick();
            }}
            onAdvanceArchive={(archiveId: string) =>
              mutateGame((d) => {
                const res = advanceVolume8HistoricalArchive(d, archiveId);
                showToast(res.message);
              })
            }
            onUnlockLongevityRoad={() =>
              mutateGame((d) => {
                const res = unlockLongevityRoad(d);
                showToast(res.message);
              })
            }
            onAdvanceLongevityRoad={() =>
              mutateGame((d) => {
                const res = advanceLongevityRoadStage(d);
                showToast(res.message);
              })
            }
            onTravelMap={(mapId) => {
              handleTravelMap(mapId);
              setActiveTab('map');
            }}
            onOpenExplorationMap={(mapId) => {
              setPreferredExplorationMapId(mapId);
              setActiveTab('exploration');
            }}
          />
        )}

        {activeTab === 'seaOfRealms' && pzModEnabled && (
          <SeaOfRealmsView
            state={gameState}
            onEnterSeaOfRealms={() =>
              mutateGame((d) => {
                const res = enterSeaOfRealms(d);
                showToast(res.message);
              })
            }
            onAdvanceChapter={() =>
              mutateGame((d) => {
                const res = advanceSeaChapter(d);
                showToast(res.message);
              })
            }
            onCraftOrUpgradeBoat={() =>
              mutateGame((d) => {
                const res = craftOrUpgradeVoyageBoat(d);
                showToast(res.message);
              })
            }
            onRepairBoat={(mode) =>
              mutateGame((d) => {
                const res = repairVoyageBoat(d, mode);
                showToast(res.message);
              })
            }
            onEmbarkVoyage={(targetRouteId: string, prep: SeaVoyagePrepOptions) =>
              mutateGame((d) => {
                const res = prepareAndEmbarkVoyage(d, targetRouteId, prep);
                showToast(res.message);
              })
            }
            onFastTravelRoute={(targetRouteId: string) =>
              mutateGame((d) => {
                const res = fastTravelStabilizedRoute(d, targetRouteId);
                showToast(res.message);
              })
            }
            onInteractFragment={(fragmentId: SeaFragmentId, action: string) =>
              mutateGame((d) => {
                const res = interactFragmentAnomaly(d, fragmentId, action);
                showToast(res.message);
              })
            }
            onPurifyDarkErosion={(method: DarkPurifyMethod) =>
              mutateGame((d) => {
                const res = purifyDarkErosion(d, method);
                showToast(res.message);
              })
            }
            onAdvanceDarkResearch={() =>
              mutateGame((d) => {
                const res = advanceDarkResearchStage(d);
                showToast(res.message);
              })
            }
            onRepairGuidingPalace={(palaceId: string) =>
              mutateGame((d) => {
                const res = repairGuidingPalace(d, palaceId);
                showToast(res.message);
              })
            }
            onRunSeaTrial={(trialId: string) =>
              mutateGame((d) => {
                const res = runSeaTrial(d, trialId);
                showToast(res.message);
              })
            }
            onObserveBoundary={(boundaryId) => {
              mutateGame((d) => {
                const res = observeSeaSovereignBoundary(d, boundaryId);
                persistIfFormal(d);
                showToast(res.message);
                if (res.pressureEncounter) setAuraPressure(res.pressureEncounter);
              });
              soundEngine.playClick();
            }}
            onRunDamStorm={() =>
              mutateGame((d) => {
                const res = runDamStormOuterEvent(d);
                showToast(res.message);
              })
            }
            onAdvanceArchive={(archiveId: string) =>
              mutateGame((d) => {
                const res = advanceSeaArchive(d, archiveId);
                showToast(res.message);
              })
            }
            onBuyShopItem={(shopItemId: string) =>
              mutateGame((d) => {
                const res = purchaseSeaShopItem(d, shopItemId);
                showToast(res.message);
              })
            }
            onTravelMap={(mapId) => {
              handleTravelMap(mapId);
              setActiveTab('map');
            }}
            onOpenExplorationMap={(mapId) => {
              setPreferredExplorationMapId(mapId);
              setActiveTab('exploration');
            }}
          />
        )}

        {activeTab === 'ultimateAncientLand' && pzModEnabled && (
          <UltimateAncientLandView
            state={gameState}
            onEnterPrelude={() =>
              mutateGame((d) => {
                const res = enterVolume10Prelude(d);
                showToast(res.message);
              })
            }
            onExecuteDamStep={(prep) =>
              mutateGame((d) => {
                const res = executeDamCrossingStep(d, {
                  useBoostItem: prep.useBoostItem,
                });
                showToast(res.message);
              })
            }
            onTravelDamSide={(target) =>
              mutateGame((d) => {
                const res = travelBetweenDamSides(d, target);
                showToast(res.message);
              })
            }
            onAdvanceChapter={() =>
              mutateGame((d) => {
                const res = advanceVol10Chapter(d);
                showToast(res.message);
              })
            }
            onInvestigateCorpse={(siteId) =>
              mutateGame((d) => {
                const res = investigateCorpseSite(d, siteId);
                showToast(res.message);
              })
            }
            onExploreDarkZone={(zoneId, useArrayStabilize) =>
              mutateGame((d) => {
                const res = exploreDarkLandZone(d, zoneId, useArrayStabilize);
                showToast(res.message);
              })
            }
            onPurifyDarkErosion={(method: DarkPurifyMethod) =>
              mutateGame((d) => {
                const res = purifyDarkErosion(d, method);
                showToast(res.message);
              })
            }
            onRepairDeepPalace={(palaceId) =>
              mutateGame((d) => {
                const res = repairDeepGuidingPalace(d, palaceId);
                showToast(res.message);
              })
            }
            onAdvanceUalLayer={() =>
              mutateGame((d) => {
                const res = advanceUltimateLandLayer(d);
                showToast(res.message);
              })
            }
            onAdvanceYuanshiStage={() =>
              mutateGame((d) => {
                const res = advanceYuanshiUltimateStage(d);
                showToast(res.message);
              })
            }
            onAdvanceDarkOrigin={(branchId: DarkOriginBranchId) =>
              mutateGame((d) => {
                const res = advanceDarkOriginBranch(d, branchId);
                showToast(res.message);
              })
            }
            onAdvanceCorpseEmperorReveal={() => {
              mutateGame((d) => {
                const res = advanceCorpseEmperorReveal(d);
                persistIfFormal(d);
                showToast(res.message);
                if (res.pressureEncounter) setAuraPressure(res.pressureEncounter);
              });
              soundEngine.playClick();
            }}
            onTriggerEmperorEcho={(echoId) => {
              mutateGame((d) => {
                const res = triggerImmortalEmperorEcho(d, echoId);
                persistIfFormal(d);
                showToast(res.message);
                if (res.pressureEncounter) setAuraPressure(res.pressureEncounter);
              });
              soundEngine.playClick();
            }}
            onAdvanceQuasiArchive={(archiveId) =>
              mutateGame((d) => {
                const res = advanceQuasiArchive(d, archiveId);
                showToast(res.message);
              })
            }
            onObserveAboveHeavens={() => {
              mutateGame((d) => {
                const res = observeAboveHeavensChannel(d);
                persistIfFormal(d);
                showToast(res.message);
                if (res.pressureEncounter) setAuraPressure(res.pressureEncounter);
              });
              soundEngine.playClick();
            }}
            onRunTrial={(trialId) =>
              mutateGame((d) => {
                const res = runVol10Trial(d, trialId);
                showToast(res.message);
              })
            }
            onBuyShopItem={(shopItemId) =>
              mutateGame((d) => {
                const res = purchaseVol10ShopItem(d, shopItemId);
                showToast(res.message);
              })
            }
            onTravelMap={(mapId) => {
              handleTravelMap(mapId);
              setActiveTab('map');
            }}
            onOpenExplorationMap={(mapId) => {
              setPreferredExplorationMapId(mapId);
              setActiveTab('exploration');
            }}
          />
        )}

        {activeTab === 'aboveHeavens' && pzModEnabled && (
          <AboveHeavensView
            state={gameState}
            onEnterAboveHeavens={() => {
              mutateGame((d) => {
                const res = enterAboveHeavens(d);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playBreakthrough();
            }}
            onPurifyCorruption={(methodId: V11PurifyMethodId) => {
              mutateGame((d) => {
                const res = purifyV11Corruption(d, methodId);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onPurifyRegion={(mapId: string) => {
              mutateGame((d) => {
                const res = purifyV11Region(d, mapId);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playCraft();
            }}
            onRefineSource={(pathId: V11SourceRefinementId) => {
              mutateGame((d) => {
                const res = refineV11Source(d, pathId);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playCraft();
            }}
            onDiscoverNode={(nodeId: string) => {
              mutateGame((d) => {
                const res = discoverV11SourceNode(d, nodeId);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onAdvanceSeal={() => {
              mutateGame((d) => {
                const nextStage = (d.aboveHeavens?.v11CompletedSealStages.length ?? 0) + 1;
                const res = advanceV11SealStage(d, nextStage);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playBreakthrough();
            }}
            onBuyShopItem={(shopItemId: string) => {
              mutateGame((d) => {
                const res = purchaseV11ShopItem(d, shopItemId);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onTravelMap={(mapId: string) => {
              handleTravelMap(mapId);
              setActiveTab('map');
            }}
            onStartBossCombat={(mapId: string, monsterId: string) => {
              handleStartCombat(mapId, monsterId, false);
            }}
            onAdvanceXiAnomaly={(anomalyId, action) => {
              mutateGame((d) => {
                const res = advanceXiAnomalyObservation(d, anomalyId, action);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
          />
        )}

        {activeTab === 'volume12' && pzModEnabled && (
          <Volume12View
            state={gameState}
            onEnterVolume12={() => {
              mutateGame((d) => {
                const res = enterVolume12(d);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playBreakthrough();
            }}
            onTravelMap={(mapId: string) => {
              handleTravelMap(mapId);
              setActiveTab('map');
            }}
            onAttemptR29Breakthrough={() => {
              mutateGame((d) => {
                const res = attemptV12R29InternalBreakthrough(d);
                if (res.ok) {
                  persistIfFormal(d);
                }
                showToast(res.message);
              });
              soundEngine.playBreakthrough();
            }}
            onAdvanceResearch={(actionId: string) => {
              let result: { ok: boolean; message: string } = {
                ok: false,
                message: '研究操作未能执行。',
              };
              mutateGame((d) => {
                const res = advanceV12ResearchTrack(d, actionId);
                result = { ok: res.ok, message: res.message };
                if (res.ok) {
                  persistIfFormal(d);
                }
                showToast(res.message);
              });
              soundEngine.playClick();
              return result;
            }}
            onPurifyCorruption={() => {
              mutateGame((d) => {
                const res = executeV12CalmBreath(d);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onClaimC03Pending={() => {
              mutateGame((d) => {
                const res = claimPendingV12C03Rewards(d);
                persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playClick();
            }}
            onClaimC04Pending={(sourceId) => {
              mutateGame((d) => {
                const res = claimPendingV12C04Rewards(d, undefined, sourceId);
                persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playClick();
            }}
            onUsePurifyPill={(itemId) => {
              mutateGame((d) => {
                const res = useV12PurificationPill(d, itemId);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onChallengeAncestor={(ancestorId) => {
              let started = false;
              mutateGame((d) => {
                const target = MONSTERS[ancestorId];
                if (!target || !target.mapId) {
                  showToast('未找到该始祖的合法挑战区域。');
                  return;
                }
                const res = startCombatActivity(d, target.mapId, ancestorId, false);
                if (!res.ok) {
                  showToast(res.reason ?? '当前无法挑战该始祖。');
                  return;
                }
                started = true;
                persistIfFormal(d);
                showToast(`已进入【${target.name}】的合法挑战。`);
              });
              if (started) setActiveTab('combat');
              soundEngine.playClick();
            }}
            onTriggerAltarBattle={(route) => {
              mutateGame((d) => {
                const res = triggerAltarFinalBattle(d, route);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playBreakthrough();
            }}
            onAttackAltarNode={(nodeIndex) => {
              mutateGame((d) => {
                const derived = computeDerivedStats(d);
                const res = attackAltarSourceNode(d, nodeIndex, derived.atk);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playBreakthrough();
            }}
            onReopenAltarWindow={() => {
              mutateGame((d) => {
                const res = reopenAltarBreakWindowWithSageResonance(d);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playBreakthrough();
            }}
            onRetreatAltarBattle={() => {
              mutateGame((d) => {
                const res = retreatAltarFinalBattle(d);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onEquipResonance={(slotId, inscriptionId) => {
              let result: { ok: boolean; message: string } = { ok: false, message: '印刻操作未执行。' };
              mutateGame((d) => {
                const res = equipV12ResonanceInscription(d, slotId, inscriptionId);
                result = { ok: res.ok, message: res.message };
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
              return result;
            }}
            onUnequipResonance={(slotId) => {
              let result: { ok: boolean; message: string } = { ok: false, message: '卸下印刻未执行。' };
              mutateGame((d) => {
                const res = unequipV12ResonanceInscription(d, slotId);
                result = { ok: res.ok, message: res.message };
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
              return result;
            }}
            onStartCraft={(recipeId) => {
              let result: { ok: boolean; reason?: string } = { ok: false, reason: '未能启动炼制。' };
              mutateGame((d) => {
                const res = startCraftingActivity(d, recipeId);
                result = res;
                if (!res.ok) {
                  showToast(res.reason ?? '无法启动炼制');
                } else {
                  appendLog(d, 'system', '已开始十二卷神兵炼制。');
                  showToast('已开始炼制。');
                }
              });
              soundEngine.playClick();
              return result;
            }}
            onStopActivity={() => {
              mutateGame((d) => {
                d.activity = { type: 'idle' };
              });
              soundEngine.playClick();
            }}
            onEquipItem={handleEquip}
            onUnequipSlot={handleUnequip}
            onStartGather={(actionId) => {
              let result: { ok: boolean; reason?: string } = { ok: false, reason: '未能启动采集。' };
              mutateGame((d) => {
                const res = startGatheringActivity(d, actionId);
                result = res;
                if (!res.ok) {
                  showToast(res.reason ?? '无法启动采集');
                } else {
                  appendLog(d, 'system', '已开始十二卷材料采集。');
                  showToast('已开始采集。');
                }
              });
              soundEngine.playClick();
              return result;
            }}
            onGoToItemSource={handleGoToItemSource}
            onExecuteWorldSeal={() => {
              mutateGame((d) => {
                const res = executeV12C05WorldSeal(d);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playBreakthrough();
            }}
            onAcceptC05SideQuest={(questId) => {
              mutateGame((d) => {
                const res = acceptV12C05SideQuest(d, questId);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onClaimC05SideQuest={(questId) => {
              mutateGame((d) => {
                const res = claimV12C05SideQuestReward(d, questId);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playBreakthrough();
            }}
            onAnswerC05Puzzle={(puzzleId, optionKey) => {
              mutateGame((d) => {
                const res = submitV12C05PuzzleAttempt(d, puzzleId, optionKey);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onStrengthenV12Equipment={(uid, mode, extra) => {
              mutateGame((d) => {
                const res = executeV12EquipmentStrengthening(d, { uid, mode, count: extra?.count, targetLevel: extra?.targetLevel });
                if (res.ok) persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onClaimC05Entitlement={(entitlementId) => {
              mutateGame((d) => {
                const res = claimV12C05AttributeEntitlements(d, entitlementId ? { entitlementId } : undefined);
                if (res.ok) persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onAllocateC05PrimordialAttr={(request) => {
              mutateGame((d) => {
                const res = executeV12C05AttributeAllocation(d, request);
                if (res.ok) persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onTravelC06Map={(mapId) => {
              if (!isV12C06MapId(mapId)) return;
              mutateGame((d) => {
                const res = travelToV12C06Map(d, mapId, Date.now());
                if (res.ok) persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playClick();
            }}
            onDiscoverC06HiddenNode={(nodeId) => {
              mutateGame((d) => {
                const res = discoverV12C06HiddenNode(d, nodeId, Date.now());
                if (res.ok) persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playClick();
            }}
            onStartC06ExploreNode={(nodeId) => {
              mutateGame((d) => {
                const res = startV12C06ExplorationNode(d, nodeId, Date.now());
                if (res.ok) persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playClick();
            }}
            onCompleteC06ExploreNode={(nodeId) => {
              mutateGame((d) => {
                const res = completeV12C06ExplorationNode(d, nodeId, Date.now());
                if (res.ok) persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playBreakthrough();
            }}
            onAcceptC06Quest={(questId) => {
              mutateGame((d) => {
                const res = acceptV12C06Quest(d, questId, Date.now());
                if (res.ok) persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playClick();
            }}
            onCompleteC06Quest={(questId) => {
              mutateGame((d) => {
                const res = completeV12C06Quest(d, questId, Date.now());
                if (res.ok) persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playBreakthrough();
            }}
            onAnswerC06Puzzle={(puzzleId, stageIndex, optionIndex) => {
              mutateGame((d) => {
                const res = submitV12C06PuzzleStageAnswer(d, puzzleId, stageIndex, optionIndex, Date.now());
                if (res.ok) persistIfFormal(d);
                showToast(res.feedback);
              });
              soundEngine.playClick();
            }}
            onStartC06PurificationIdle={(zoneId) => {
              mutateGame((d) => {
                const res = startV12C06PurificationIdle(d, zoneId, Date.now(), {
                  replaceExistingActivity: true,
                });
                if (res.ok) persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playClick();
            }}
            onStopC06PurificationIdle={() => {
              mutateGame((d) => {
                const res = stopV12C06PurificationIdle(d, Date.now());
                if (res.ok) persistIfFormal(d);
                showToast(res.reason);
              });
              soundEngine.playClick();
            }}
            onStartC06Combat={(mapId, monsterId) => {
              mutateGame((d) => {
                const res = startCombatActivity(d, mapId, monsterId, true, Date.now());
                if (res.ok) {
                  persistIfFormal(d);
                  showToast(`已迎战【${MONSTERS[monsterId]?.name ?? monsterId}】。`);
                } else {
                  showToast(res.reason ?? '无法发起净世战斗。');
                }
              });
              soundEngine.playClick();
            }}
            onStartC06CopperCoffin={(mapId, tier) => {
              mutateGame((d) => {
                const res = startCombatActivity(
                  d,
                  mapId,
                  'special_boss_copper_coffin_lord',
                  false,
                  Date.now(),
                  { copperCoffinTier: tier }
                );
                if (res.ok) {
                  persistIfFormal(d);
                  showToast(`已发起【三世铜棺之主 · 第 ${tier} 档】在线试炼。`);
                } else {
                  showToast(res.reason ?? '无法发起三世铜棺试炼。');
                }
              });
              soundEngine.playClick();
            }}
            onExecuteC06Refinement={(recipeId, mode, customCount) => {
              mutateGame((d) => {
                const tx = allocateV12C06TransactionIdentity(d, 'origin_refinement', Date.now());
                const res = executeV12C06OriginRefinement(d, {
                  recipeId,
                  mode,
                  customCount,
                  txId: tx.txId,
                  txSeq: tx.txSeq,
                  now: tx.txTs,
                  source: 'online',
                });
                if (res.ok) persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onExchangeC06TerminalGear={(itemId) => {
              mutateGame((d) => {
                const tx = allocateV12C06TransactionIdentity(d, 'terminal_equipment_exchange', Date.now());
                const res = exchangeV12C06TerminalEquipment(d, {
                  itemId,
                  txId: tx.txId,
                  txSeq: tx.txSeq,
                  now: tx.txTs,
                  source: 'online',
                });
                if (res.ok) persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onStrengthenC06TerminalGear={(uid) => {
              mutateGame((d) => {
                const tx = allocateV12C06TransactionIdentity(d, 'terminal_equipment_strengthen', Date.now());
                const res = strengthenV12C06TerminalEquipment(d, {
                  uid,
                  txId: tx.txId,
                  txSeq: tx.txSeq,
                  now: tx.txTs,
                  source: 'online',
                });
                if (res.ok) persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onClaimC06PendingDrops={() => {
              mutateGame((d) => {
                const tx = allocateV12C06TransactionIdentity(d, 'pending_coffin_drop_claim', Date.now());
                const res = claimV12C06PendingCopperCoffinDrops(d, {
                  txId: tx.txId,
                  txSeq: tx.txSeq,
                  now: tx.txTs,
                });
                if (res.ok) persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onExchangeC06BeyondPill={(pillId, quantity) => {
              mutateGame((d) => {
                const tx = allocateV12C06TransactionIdentity(d, 'beyond_pill_exchange', Date.now());
                const res = exchangeAndConsumeV12C06BeyondPill(d, {
                  pillId,
                  quantity,
                  txId: tx.txId,
                  txSeq: tx.txSeq,
                  now: tx.txTs,
                  source: 'online',
                });
                if (res.ok) persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onClaimC06Achievement={(achievementId) => {
              mutateGame((d) => {
                const res = claimV12C06Achievement(d, achievementId, Date.now());
                if (res.ok) persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onClaimC06LegacyBackfill={(achievementId) => {
              mutateGame((d) => {
                const res = claimV12LegacyAchievementBackfill(d, achievementId);
                if (res.ok) persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onClaimC06MemorialToken={() => {
              mutateGame((d) => {
                const res = claimV12C06MemorialToken(d);
                if (res.ok) persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
            onResolveEnding={(preferred) => {
              const target = normalizeV12EndingType(preferred);
              if (
                target === 'shatter_origin' &&
                isV12EndingIrreversible(target) &&
                checkGlobalSaveWriteAccess(gameState, Date.now(), '第十二卷').allowed &&
                evaluateV12ShatterOriginReadiness(gameState).ready
              ) {
                setPendingV12EndingConfirm('shatter_origin');
                soundEngine.playClick();
                return;
              }
              mutateGame((d) => {
                const res = resolveVolume12Ending(d, preferred);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playBreakthrough();
            }}
          />
        )}

        {activeTab === 'volume13' && pzModEnabled && (
          <React.Suspense fallback={<div className="p-6 text-sm text-[#E2C896]">正在加载【超脱诸世】模块…</div>}>
            <Volume13Root
              hostState={gameState}
              slotId={activeSlotId}
              v13State={gameState.volume13}
              onCommitHostState={(nextHost, feedback) => {
                mutateGame((d) => {
                  Object.assign(d, nextHost);
                  persistIfFormal(d);
                });
                showToast(feedback.message);
              }}
              onCommitV13State={(nextV13, feedback) => {
                mutateGame((d) => {
                  d.volume13 = nextV13;
                  persistIfFormal(d);
                });
                showToast(feedback.message);
              }}
            />
          </React.Suspense>
        )}

        {activeTab === 'combat' && (
          <CombatView
            state={gameState}
            stats={stats}
            onStartCombat={handleStartCombat}
            onStopCombat={handleStopActivity}
            onUpdateSettings={handleUpdateSettings}
            onSelectCombatStyle={handleSelectCombatStyle}
            onUpdateCombatStrategy={handleUpdateCombatStrategy}
            onReorderSkillRule={handleReorderSkillRule}
            onUpdateSkillRule={handleUpdateSkillRule}
            onSaveCombatPreset={handleSaveCombatPreset}
            onApplyCombatPreset={handleApplyCombatPreset}
            onDeleteCombatPreset={handleDeleteCombatPreset}
            onOpenVolume12={() => setActiveTab('volume12')}
          />
        )}

        {activeTab === 'cultivation' && (
          <CultivationView
            state={gameState}
            stats={stats}
            onStartCultivate={handleStartCultivate}
            onStartImmortalBranchTrain={handleStartImmortalBranchTrain}
            onStopCultivate={handleStopActivity}
            onAttemptBreakthrough={handleBreakthrough}
            onAttemptV12R29Breakthrough={() => {
              mutateGame((d) => {
                const res = attemptV12R29InternalBreakthrough(d);
                if (res.ok) {
                  persistIfFormal(d);
                }
                showToast(res.message);
              });
              soundEngine.playBreakthrough();
            }}
            onRefineRoot={(el: ElementType) => {
              mutateGame((d) => {
                const res = refineSpiritRoot(d, el);
                if (!res.ok) showToast(res.reason ?? '无法温养');
                else showToast('灵根温养提纯成功！');
              });
            }}
            onGoToItemSource={handleGoToItemSource}
            onGoToTrialBoss={handleGoToTrialBoss}
            onGoToExplorationMap={handleGoToExplorationMap}
          />
        )}

        {activeTab === 'talents' && (
          <TalentsView
            state={gameState}
            onUnlockTalent={handleUnlockTalent}
            onToggleTalent={handleToggleTalent}
            onComprehendTalent={handleComprehendTalent}
          />
        )}

        {activeTab === 'daoTree' && (
          <DaoTreeView
            state={gameState}
            onUnlockNode={handleUnlockDaoNode}
            onRefundNode={handleRefundDaoNode}
            onResetTree={handleResetDaoTree}
            onSwitchPreset={handleSwitchDaoPreset}
            onRenamePreset={handleRenameDaoPreset}
            onImportPreset={handleImportDaoPreset}
            onToast={showToast}
          />
        )}

        {activeTab === 'chronicle' && pzModEnabled && (
          <ChronicleView
            state={gameState}
            initialSubTab={preferredChronicleSubTab}
            onAcceptClue={handleAcceptClue}
            onExploreClue={handleExploreClue}
            onNavigateToMap={handleNavigateToMap}
            onInteractCharacter={handleInteractCharacter}
            onCompleteProjection={handleCompleteProjection}
            onClaimInheritance={handleClaimInheritance}
            onCompareCh1Clues={(compareId) => {
              mutateGame((d) => {
                const res = compareCh1HistoricalClues(d, compareId);
                persistIfFormal(d);
                showToast(res.message);
              });
              soundEngine.playClick();
            }}
          />
        )}

        {(activeTab === 'skills' || activeTab === 'crafting') && (
          <SkillsCraftingView
            mode={activeTab}
            state={gameState}
            preferredSkillId={preferredSkillId}
            onStartGather={handleStartGather}
            onStartCraft={handleStartCraft}
            onStopActivity={handleStopActivity}
            onGoToItemSource={handleGoToItemSource}
          />
        )}

        {(activeTab === 'equipment' || activeTab === 'inventory') && (
          <EquipmentInventoryView
            mode={activeTab}
            state={gameState}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
            onAutoEquipBest={handleAutoEquipBest}
            onUseItem={handleUseItem}
            onSellItem={handleSellItem}
            onDismantleItem={handleDismantleItem}
            onToggleLock={handleToggleLock}
            onBatchSellEquipment={handleBatchSellEquipment}
            onBatchDismantleEquipment={handleBatchDismantleEquipment}
          />
        )}

        {(activeTab === 'techniques' ||
          activeTab === 'quests' ||
          activeTab === 'sect' ||
          activeTab === 'codex' ||
          activeTab === 'settings') && (
          <ProgressionViews
            tab={activeTab}
            state={gameState}
            activeSlotId={activeSlotId}
            onToggleTechnique={(id) => {
              mutateGame((d) => {
                const res = toggleTechniqueEquip(d, id);
                if (!res.ok && res.reason) showToast(res.reason);
              });
            }}
            onUpgradeTechnique={(id) => {
              mutateGame((d) => {
                const res = upgradeTechniqueLevel(d, id);
                if (!res.ok && res.reason) showToast(res.reason);
              });
            }}
            onAcceptQuest={handleAcceptQuest}
            onClaimQuest={handleClaimQuest}
            onGoToQuest={handleGoToQuest}
            onJoinSect={(sectId) => {
              mutateGame((d) => {
                const res = joinSect(d, sectId);
                if (!res.ok && res.reason) showToast(res.reason);
                else showToast('已正式拜入宗门！');
              });
            }}
            onDoSectTask={() => {
              mutateGame((d) => {
                const res = doSectContributionTask(d);
                if (!res.ok && res.reason) showToast(res.reason);
                else showToast('完成宗门差事，贡献度提升！');
              });
            }}
            onBuySectItem={(itemId) => {
              mutateGame((d) => {
                const res = buyFromSectShop(d, itemId);
                if (!res.ok && res.reason) showToast(res.reason);
                else showToast('兑换成功！');
              });
            }}
            onSelectPet={(petId) => {
              mutateGame((d) => {
                const res = setActivePet(d, petId);
                if (!res.ok && res.reason) showToast(res.reason);
              });
            }}
            onUpdateSettings={handleUpdateSettings}
            onToggleModPack={handleToggleModPack}
            onRedeemCdk={handleRedeemCdk}
            onManualSave={() => {
              if (isSandboxMode) {
                const msg = '当前处于隔离沙盒模式，已阻止覆盖正式存档。';
                showToast(msg);
                return { ok: false, message: msg };
              }
              const res = persistIfFormal(latestStateRef.current);
              if (!res.ok) {
                return {
                  ok: false,
                  message: `保存受保护拦截或失败：${res.reason}`,
                };
              }
              refreshSlotsSnapshot();
              const slotNum = activeSlotIdRef.current
                ? getSaveSlotIndex(activeSlotIdRef.current)
                : null;
              return {
                ok: true,
                message: res.backupUpdated
                  ? `已加密保存${slotNum ? `【存档槽位 ${slotNum}】` : '当前'}进度，并完成滚动备份校验。`
                  : `已加密保存${slotNum ? `【存档槽位 ${slotNum}】` : '当前'}进度。`,
              };
            }}
            onImportJson={handleImportJson}
            onSimulateOfflineDemo={handleSimulateOfflineDemo}
            onResetSave={() => {
              if (isSandboxMode) {
                handleExitSandbox();
                return;
              }
              const targetSlot = activeSlotIdRef.current;
              if (!targetSlot) return;
              executeProtectedSlotReset(targetSlot, '无名少侠', 'normal_reset', 'title');
            }}
          />
        )}

        {activeTab === 'leaderboard' && (
          <QianlongLeaderboardView
            state={gameState}
            onUpdateLeaderboardMeta={(patch) => {
              applyStateAction(
                (next) => {
                  const prev = next.leaderboard ?? { peakCombatPower: 0 };
                  next.leaderboard = {
                    ...prev,
                    ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
                    peakCombatPower: Math.max(
                      prev.peakCombatPower ?? 0,
                      patch.peakCombatPower ?? 0
                    ),
                    ...(patch.lastSubmittedAt !== undefined
                      ? { lastSubmittedAt: patch.lastSubmittedAt }
                      : {}),
                  };
                },
                { persist: true }
              );
            }}
          />
        )}

        {activeTab === 'dev' && gameState.devModeUnlocked && (
          <DeveloperDiagnosticsView
            state={gameState}
            activeSlotId={activeSlotId}
            isSandboxMode={isSandboxMode}
            onEnterSandbox={handleEnterSandbox}
            onExitSandbox={handleExitSandbox}
            onSandboxAction={handleSandboxAction}
          />
        )}
      </main>

      {/* Desktop Right Live Status & Combat Log Sidebar */}
      <div className="hidden lg:block h-full overflow-hidden">
        <RightSidebar
          state={gameState}
          stats={stats}
          onStopActivity={handleStopActivity}
          onQuickRest={() => {
            mutateGame((d) => restAtSafeZone(d));
            showToast('气血与内力已回复满值。');
          }}
          onNavigate={(t) => setActiveTab(t as NavTab)}
          onChangeSpeed={handleChangeSpeed}
        />
      </div>

      {/* Mobile Log Drawer */}
      {mobileLogOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/70 flex justify-end">
          <div className="w-80 max-w-full h-full bg-[#11141A] flex flex-col">
            <div className="px-4 py-3 border-b border-[#E8E2D5]/10 flex justify-between items-center">
              <span className="text-sm font-bold text-[#E2C896]">状态与战报</span>
              <button
                type="button"
                onClick={() => setMobileLogOpen(false)}
                className="text-xs text-[#A8A090] px-2 py-1"
              >
                关闭
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <RightSidebar
                state={gameState}
                stats={stats}
                onStopActivity={handleStopActivity}
                onQuickRest={() => mutateGame((d) => restAtSafeZone(d))}
                onNavigate={(t) => {
                  setActiveTab(t as NavTab);
                  setMobileLogOpen(false);
                }}
                onChangeSpeed={handleChangeSpeed}
              />
            </div>
          </div>
        </div>
      )}

      {/* Mobile More Modules Sheet */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/75 flex items-end">
          <div className="w-full max-h-[82vh] overflow-y-auto bg-[#14171D] border-t border-[#C9A96E]/30 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-serif-title text-sm font-bold text-[#E2C896]">全部江湖系统</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs text-[#A8A090] px-2 py-1"
              >
                关闭
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {visibleNavItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`py-2.5 text-xs rounded-xs border ${
                    activeTab === item.id
                      ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                      : 'bg-[#1A1F29] text-[#D6CEBE] border-[#E8E2D5]/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (height 56px, touch targets >= 44px) */}
      <nav
        aria-label="移动端快捷导航"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#11141A] border-t border-[#C9A96E]/20 grid grid-cols-5"
      >
        {(
          [
            { id: 'home', label: '角色' },
            { id: 'map', label: '地图' },
            { id: 'combat', label: '战斗' },
            { id: 'cultivation', label: '修炼' },
          ] as { id: NavTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveTab(item.id);
              setMobileMenuOpen(false);
            }}
            className={`flex items-center justify-center text-xs font-medium ${
              activeTab === item.id ? 'text-[#E2C896] bg-[#1B202A]' : 'text-[#A8A090]'
            }`}
          >
            {item.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className={`flex items-center justify-center text-xs font-medium ${
            mobileMenuOpen ? 'text-[#E2C896] bg-[#1B202A]' : 'text-[#A8A090]'
          }`}
        >
          更多
        </button>
      </nav>

      {/* Modals */}
      {offlineReport && (
        <OfflineReportModal report={offlineReport} onClose={() => setOfflineReport(null)} />
      )}

      {breakthroughInfo && (
        <BreakthroughModal
          realmName={breakthroughInfo.realmName}
          awakenedImmortal={breakthroughInfo.awakenedImmortal}
          roots={gameState.spiritRoot.roots}
          onClose={() => setBreakthroughInfo(null)}
        />
      )}

      {auraPressure && (
        <AuraPressureModal
          encounter={auraPressure}
          onClose={() => setAuraPressure(null)}
        />
      )}

      {pendingV12EndingConfirm === 'shatter_origin' && (
        <div
          data-testid="v12-ending-confirm-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="w-full max-w-md bg-[#151921] border border-[#E07A68]/50 rounded-xs p-5 space-y-4 shadow-2xl">
            <div className="space-y-1">
              <div className="text-xs tracking-wider text-[#E07A68] font-semibold">
                不可逆终局确认 · 十二卷真结局
              </div>
              <h3 className="text-base font-semibold text-[#F5EFE3]">
                确认结算【真结局② · 永久破源（重创本源）】？
              </h3>
            </div>
            <div className="p-3 bg-[#101319] border border-[#E07A68]/30 rounded-xs text-xs text-[#D6CEBE] space-y-1.5 leading-relaxed">
              <p>
                · 此结局一经结算<strong className="text-[#E07A68]">永久不可逆</strong>，无法回退或改选结局①。
              </p>
              <p>
                · 结算后本存档将立即进入<strong className="text-[#E2C896]">终局只读锁定状态</strong>
                ，不再允许继续修改玩法进度。
              </p>
              <p className="text-[#A8A090]">
                · 正史既定约束保持：重创高原黑雾本源，不替代石昊最终战，不解封高原终极与上苍之上手封印。
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                data-testid="v12-ending-confirm-cancel"
                onClick={() => setPendingV12EndingConfirm(null)}
                className="px-3 py-1.5 text-xs bg-[#1E2430] border border-[#E8E2D5]/15 text-[#D6CEBE] hover:text-[#F5EFE3] rounded-xs cursor-pointer"
              >
                取消返回
              </button>
              <button
                type="button"
                data-testid="v12-ending-confirm-submit"
                onClick={() => {
                  const target = pendingV12EndingConfirm;
                  setPendingV12EndingConfirm(null);
                  mutateGame((d) => {
                    const res = resolveVolume12Ending(d, target);
                    persistIfFormal(d);
                    showToast(res.message);
                  });
                  soundEngine.playBreakthrough();
                }}
                className="px-3.5 py-1.5 text-xs font-semibold bg-[#E07A68]/20 border border-[#E07A68]/60 text-[#F5EFE3] hover:bg-[#E07A68]/30 rounded-xs cursor-pointer"
              >
                确认永久破源（不可逆）
              </button>
            </div>
          </div>
        </div>
      )}

      {shellState === 'paused' && (
        <PauseModal
          combatPower={stats.combatPower}
          realmName={effectiveRealm.fullName}
          totalKills={gameState.statsTracker.totalKills}
          activeSlotLabel={
            activeSlotId ? `存档槽位 ${getSaveSlotIndex(activeSlotId)}` : null
          }
          onResume={() => setShellState('playing')}
          onReturnTitle={() => {
            if (isSandboxRef.current) {
              handleExitSandbox();
            } else if (activeSlotIdRef.current && !resetInFlightRef.current) {
              persistIfFormal(latestStateRef.current, { syncReactState: false });
            }
            const prevSlot = activeSlotIdRef.current;
            deactivateSlotSession();
            refreshSlotsSnapshot();
            if (prevSlot) {
              setSelectedSlotId(prevSlot);
            }
            setActiveTab('home');
            setShellState('title');
          }}
        />
      )}
    </div>
  );
}
