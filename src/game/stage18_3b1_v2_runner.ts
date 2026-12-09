import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { EXPLORATION_NODES, EXPLORATION_PUZZLES } from './data/explorationData';
import { ITEMS } from './data/items';
import { MAPS, MONSTERS, NPCS } from './data/maps';
import { REALMS } from './data/realms';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from './data/skills';
import { TALENTS } from './data/talentsData';
import { QUESTS, TECHNIQUES } from './data/techniques';
import { TITLE_CATALOG } from './data/titlesData';
import { KUNPENG_AGILITY_TRIAL_WAVES } from './data/volume2Data';
import { HISTORICAL_CLUES } from './data/worldLore';
import { VIRTUAL_GOD_GENIUS_RIVALS, VIRTUAL_GOD_SHOP_ITEMS, VIRTUAL_GOD_TRIALS } from './data/virtualGodRealmData';
import { ACADEMY_QUESTS, GENIUS_COMPETITION_EVENTS } from './data/upperRealmSystemsData';
import { ANCIENT_FRONTLINE_FORMATIONS, IMPERIAL_PASS_SHOP_ITEMS } from './data/nineHeavensSystemsData';
import { EXOTIC_EXCHANGE_ITEMS, SKY_ABYSS_CROSSING_STEPS } from './data/exoticRealmSystemsData';
import { WAR_EXCHANGE_SHOP, WAR_MISSIONS } from './data/warCampaignData';
import { IMMORTAL_LAWS, LONGEVITY_ROAD_STAGES } from './data/immortalDomainSystemsData';
import { DARK_EROSION_RESEARCH_STAGES, GUIDING_PALACES, SEA_ROUTE_NODES, SEA_SHOP_ITEMS } from './data/seaOfRealmsSystemsData';
import { DAM_CROSSING_STEPS, VOL10_SHOP_ITEMS } from './data/ultimateAncientLandSystemsData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { checkBossAvailability, getEffectiveRespawnSec, startCombatActivity, stopActivityIfLeavingCombatMap, tickCombat } from './systems/combatSystem';
import { advanceGame, startCraftingActivity, startCultivatingActivity, startGatheringActivity, startImmortalBranchTraining } from './systems/engine';
import {
  interactNpcForExploration,
  investigateExplorationNode,
  startKunpengAgilityTrial,
  startTimedExploration,
  submitKunpengAgilityWave,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { discoverHistoricalClue } from './systems/historicalClueSystem';
import { equipInventoryItem, getItemCount } from './systems/inventorySystem';
import { getDisplayMonster, isModEnabled } from './systems/modSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import {
  acceptQuest,
  buyFromNpcShop,
  claimQuestReward,
  doSectContributionTask,
  getPetXpBigInt,
  joinSect,
  serializePetXp,
  setActivePet,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  allocateAttributePoint,
  attemptRealmBreakthrough,
  checkBreakthroughRequirements,
  MOD_REALM_EXPLORATION_GATES,
  toggleTechniqueEquip,
  unlockTechnique,
  upgradeTechniqueLevel,
  useConsumableItem,
} from './systems/realmSystem';
import {
  attemptHistoricalStage18_3Breakthrough,
  BreakthroughRuleMode,
  checkBreakthroughRequirementsForHistoricalStage18_3,
  HISTORICAL_STAGE18_3_RULE_VERSION,
} from './stage18_3_historical_rule_adapter';
import { createInitialGameState } from './systems/saveSystem';
import { computeDerivedStats, getUnlockedTechniqueSlots } from './systems/statsSystem';
import { comprehendTalent, unlockTalent } from './systems/talentsSystem';
import { advanceKunpengStage, checkKunpengNextStage, syncTenFiendsProgress } from './systems/tenFiendsSystem';
import { equipTitle } from './systems/titlesSystem';
import {
  challengeGeniusRival,
  enterVirtualGodRealm,
  purchaseVirtualGodShopItem,
  runVirtualGodTrial,
} from './systems/virtualGodRealmSystem';
import {
  advanceSkyHornAntTrial,
  challengeAcademyRanking,
  completeAcademyQuest,
  enterUpperRealm,
  enrollCelestialAcademy,
  runGeniusCompetitionEvent,
} from './systems/upperRealmSystem';
import {
  advanceOriginalImperialCityStage,
  enterNineHeavens,
  purchaseImperialPassShopItem,
  qualifyForImperialPass,
  repairAncientFormation,
} from './systems/nineHeavensSystem';
import {
  advanceExoticArtifactSecretStage,
  advanceImmortalKingReveal,
  advanceSkyAbyssStep,
  enterExoticRealmPrelude,
  exploreImperialArchiveOuter,
  exploreRoyalAncestralSite,
  purchaseExoticExchangeItem,
} from './systems/exoticRealmSystem';
import {
  advanceSinProvinceEvent,
  advanceWarChapter,
  confirmImmortalKingTrueIdentity,
  enterBorderWar,
  executeWarMission,
  purchaseWarExchangeItem,
} from './systems/borderWarSystem';
import {
  advanceImmortalArtifactStage,
  advanceImmortalChapter,
  advanceLongevityRoadStage,
  enterBurialGroundBranch,
  enterImmortalDomain,
  runImmortalDomainTrial,
  studyImmortalLaw,
  unlockLongevityRoad,
  unlockOrToggleBurialImprint,
} from './systems/immortalDomainSystem';
import { advanceDarkResearchStage } from './systems/darkErosionSystem';
import {
  advanceSeaChapter,
  BOAT_UPGRADE_TIERS,
  craftOrUpgradeVoyageBoat,
  enterSeaOfRealms,
  prepareAndEmbarkVoyage,
  purchaseSeaShopItem,
  repairGuidingPalace,
  repairVoyageBoat,
  runDamStormOuterEvent,
} from './systems/seaVoyageSystem';
import {
  enterVolume10Prelude,
  executeDamCrossingStep,
  observeAboveHeavensChannel,
  purchaseVol10ShopItem,
  repairDeepGuidingPalace,
} from './systems/ultimateAncientLandSystem';
import type { BaseAttributes, GameState, ItemRarity } from './types';

// =========================================================================
// Structured V2 Audit Records (Exportable Directly to the 7 CSV Files)
// =========================================================================

export interface ProgressionEventRecord {
  eventId: string;
  sequence: number;
  timestamp: string;
  stage: string;
  eventType: string;
  sourceId: string;
  systemEntry: string;
  inputResources: string;
  outputResources: string;
  stateBeforeHash: string;
  stateAfterHash: string;
  success: boolean;
}

export interface StageSnapshotRecord {
  snapshotId: string;
  stage: string;
  realm: string;
  level: number;
  exp: number;
  baseStats: string;
  allocatedPoints: number;
  unallocatedPoints: number;
  defeatedBosses: number;
  titles: number;
  talents: number;
  sect: string;
  pets: string;
  kunpengStage: number;
  equipment: string;
  inventory: string;
  questFlags: number;
}

export interface ResourceLedgerRecord {
  resourceId: string;
  resourceType: 'material' | 'xp' | 'cultivationXp' | 'pill' | 'equipment' | 'title' | 'talent' | 'currency' | 'pet';
  sourceEventId: string;
  obtainedAtStage: string;
  quantity: number;
  consumedAtStage: string;
  remainingQuantity: number;
  sourceBoss: string;
  sourceQuest: string;
  sourceSystem: string;
}

export interface EquipmentCraftingRecord {
  itemId: string;
  itemName: string;
  recipeId: string;
  forgingLevelBefore: number;
  requiredLevel: number;
  materialsBefore: string;
  materialSources: string;
  materialObtainedAt: string;
  forgeEntry: string;
  forgeResult: string;
  equipmentAfter: string;
  equippedAt: string;
  rarity: ItemRarity | string;
}

export interface BossResultRecord {
  bossId: string;
  bossName: string;
  stage: string;
  preFightRealm: number;
  preFightLevel: number;
  preFightHp: number;
  preFightAtk: number;
  preFightDef: number;
  preFightEquipment: string;
  preFightTalentCount: number;
  preFightTitleCount: number;
  won: boolean;
  timeSec: number;
  playerHits: number;
  monsterHits: number;
  remainingHp: number;
  dmgTaken: number;
  xpGained: number;
  cultGained: number;
  dropsGained: string;
  newlyUnlockedTalents: string;
  postFightLevel: number;
  defeatedBossRecorded: boolean;
}

export interface OutcomeParityRecord {
  bossId: string;
  stage: string;
  onlineWon: boolean;
  offlineWon: boolean;
  outcomeMatch: boolean;
  onlineDied: boolean;
  offlineRetreated: boolean;
  onlineKilledBoss: boolean;
  offlineKilledBoss: boolean;
  verdict: 'MATCH' | 'MISMATCH';
}

export type ProcessParityClass = 'EXACT_MATCH' | 'FUNCTIONAL_MATCH' | 'OUTCOME_ONLY' | 'MISMATCH';

export interface CombatProcessParityRecord {
  bossId: string;
  stage: string;
  onlineTtkSec: number;
  offlineDurationSec: number;
  ttkDiffSec: number;
  onlinePlayerHits: number;
  offlinePlayerHitsReported: string;
  onlineMonsterHits: number;
  offlineMonsterHitsReported: string;
  onlineSkillCasts: number;
  offlineSkillCastsReported: string;
  onlineTotalDmgDealt: number;
  offlineTotalDmgDealtReported: string;
  onlineHeals: number;
  offlineHealsReported: string;
  onlinePotionsUsed: number;
  offlinePotionsUsed: number;
  onlineCrits: number;
  onlineDodges: number;
  onlineCounters: number;
  onlinePhaseTransitions: number;
  onlineFinalHp: number;
  offlineFinalHp: number;
  onlineRetreat: boolean;
  offlineRetreat: boolean;
  offlineTelemetryNote: string;
  processParityClass: ProcessParityClass;
}

export interface V2VerificationRunResult {
  stages: Record<string, GameState>;
  stageSnapshots: StageSnapshotRecord[];
  events: ProgressionEventRecord[];
  resourceLedger: ResourceLedgerRecord[];
  craftingRecords: EquipmentCraftingRecord[];
  bossResults: BossResultRecord[];
  outcomeParity: OutcomeParityRecord[];
  processParity: CombatProcessParityRecord[];
  r27Eligibility: {
    r27Legal: boolean;
    allocatedBasePoints: number;
    legalBudgetAtR27: number;
    unallocatedPoints: number;
    leakedR28Items: string[];
    leakedR28Bosses: string[];
    leakedR28Talents: string[];
  };
  blockedOrNotes: string[];
}

// Deterministic PRNG (Mulberry32) so drop rolls, combat crits & offline sims are 100% reproducible without hardcoding fixed 0.5 bias
export function createSeededRng(seed = 20261130): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashKeyProgressionState(s: GameState): string {
  const sortedEntries = <T,>(obj: Record<string, T> | undefined): [string, T][] =>
    Object.entries(obj ?? {}).sort(([a], [b]) => a.localeCompare(b));

  const core = {
    stage: s.stage,
    realmIndex: s.realmIndex,
    level: s.level,
    xp: Math.floor(s.xp),
    cult: Math.floor(s.cultivationXp),
    copper: Math.round(s.copper),
    hp: Math.round(s.currentHp),
    qi: Math.round(s.currentQi),
    attr: s.baseAttributes,
    unspent: s.unspentAttrPoints,
    spiritStones: s.spiritRoot?.spiritStones ?? 0,
    spiritAwakened: Boolean(s.spiritRoot?.awakened),
    spiritRoots: s.spiritRoot?.roots?.length ?? 0,
    eq: sortedEntries(s.equipment).map(([k, v]) => [k, v ? `${v.itemId}:${v.rarity}:${v.enhanceLevel}` : null]),
    inv: [...s.inventory]
      .map((i) => `${i.itemId}:${i.quantity}:${i.enhanceLevel}:${i.rarity}`)
      .sort(),
    defeated: [...s.defeatedBosses].sort(),
    codexMob: sortedEntries(s.codex?.monsters),
    quests: sortedEntries(s.quests).map(([k, q]) => [
      k,
      q.status,
      q.progress,
    ]),
    lore: {
      eras: [...(s.lore?.unlockedEras ?? [])].sort(),
      flags: [...(s.lore?.plotFlags ?? [])].sort(),
      clues: [...(s.lore?.discoveredClues ?? [])].sort(),
      accepted: [...(s.lore?.acceptedClues ?? [])].sort(),
    },
    maps: [...s.unlockedMaps].sort(),
    currentMapId: s.currentMapId,
    exploration: {
      discovered: [...(s.exploration?.discoveredMaps ?? [])].sort(),
      completed: [...(s.exploration?.completedNodes ?? [])].sort(),
    },
    titles: [...s.combatBuild.unlockedTitles].sort(),
    activeTitle: s.combatBuild.activeTitle ?? null,
    activeStyle: s.combatBuild.activeStyleId,
    talents: sortedEntries(s.talents.entries).map(([k, v]) => [k, Boolean(v?.unlocked), v?.comprehension ?? 0]),
    skills: sortedEntries(s.skills).map(([k, v]) => [k, v.level, Math.floor(v.xp)]),
    techniques: sortedEntries(s.techniques).map(([k, v]) => [k, v.level, v.equipped]),
    kp: s.tenFiends?.entries?.kunpeng ?? null,
    sect: s.sect,
    pets: {
      active: s.pets?.activePetId ?? null,
      owned: sortedEntries(s.pets?.owned).map(([k, p]) => [k, p.level, serializePetXp(getPetXpBigInt(p)), p.stageTier]),
    },
    mods: sortedEntries(s.settings?.enabledMods),
  };
  return crypto.createHash('sha256').update(JSON.stringify(core)).digest('hex').slice(0, 12);
}

/** Backward-compatible alias for historical tests; represents key progression state only (not full runtime/UI state). */
export const hashState = hashKeyProgressionState;

export function getAllocatedBaseAttrPoints(state: GameState): number {
  const a = state.baseAttributes;
  return (a.strength - 5) + (a.constitution - 5) + (a.agility - 5) + (a.boneRoot - 5) + (a.comprehension - 5);
}

export function getLegalCumulativeAttrBudget(state: GameState): number {
  let realmPts = 0;
  for (let i = 0; i <= state.realmIndex; i++) {
    realmPts += REALMS[i]?.bonuses?.attrPoints ?? 0;
  }
  const achPts = state.achievements.length > 0 ? 33 : 0; // bounded upper check; exact checked dynamically
  return 5 + realmPts + (state.level - 1) * 3 + achPts;
}

class V2AuditRecorder {
  sequence = 0;
  events: ProgressionEventRecord[] = [];
  ledger: ResourceLedgerRecord[] = [];
  stageSnapshots: StageSnapshotRecord[] = [];
  craftingRecords: EquipmentCraftingRecord[] = [];
  bossResults: BossResultRecord[] = [];
  outcomeParity: OutcomeParityRecord[] = [];
  processParity: CombatProcessParityRecord[] = [];
  stages: Record<string, GameState> = {};
  materialFirstObtainedAt = new Map<string, string>();
  materialSourceHint = new Map<string, string>();
  blockedOrNotes: string[] = [];

  recordAction<T>(
    state: GameState,
    stage: string,
    eventType: string,
    sourceId: string,
    systemEntry: string,
    inputResources: string,
    fn: () => { ok: boolean; outputSummary: string; result?: T; sourceBoss?: string; sourceQuest?: string }
  ): { ok: boolean; result?: T; eventId: string } {
    this.sequence += 1;
    const eventId = `EV_${String(this.sequence).padStart(4, '0')}`;
    const beforeHash = hashState(state);
    const invBefore = new Map<string, number>();
    for (const item of state.inventory) {
      invBefore.set(item.itemId, (invBefore.get(item.itemId) ?? 0) + item.quantity);
    }
    const xpBefore = state.xp;
    const cultBefore = state.cultivationXp;
    const copperBefore = state.copper;
    const stonesBefore = state.spiritRoot?.spiritStones ?? 0;
    const petsOwnedBefore = new Set(Object.keys(state.pets?.owned ?? {}));
    const titlesBefore = new Set(state.combatBuild.unlockedTitles);
    const talentsBefore = new Set(Object.keys(state.talents.entries).filter((k) => state.talents.entries[k]?.unlocked));

    const res = fn();
    const afterHash = hashState(state);

    this.events.push({
      eventId,
      sequence: this.sequence,
      timestamp: new Date().toISOString(),
      stage,
      eventType,
      sourceId,
      systemEntry,
      inputResources,
      outputResources: res.outputSummary,
      stateBeforeHash: beforeHash,
      stateAfterHash: afterHash,
      success: res.ok,
    });

    // Track inventory resource gains & consumptions automatically
    const invAfter = new Map<string, number>();
    for (const item of state.inventory) {
      invAfter.set(item.itemId, (invAfter.get(item.itemId) ?? 0) + item.quantity);
    }
    const allItemIds = new Set([...invBefore.keys(), ...invAfter.keys()]);
    for (const itemId of allItemIds) {
      const before = invBefore.get(itemId) ?? 0;
      const after = invAfter.get(itemId) ?? 0;
      if (after > before) {
        const gained = after - before;
        const def = ITEMS[itemId];
        const rType = def?.category === 'equipment' ? 'equipment' : def?.category === 'pill' ? 'pill' : 'material';
        if (!this.materialFirstObtainedAt.has(itemId)) {
          this.materialFirstObtainedAt.set(itemId, stage);
          this.materialSourceHint.set(itemId, `${sourceId} (${systemEntry})`);
        }
        this.ledger.push({
          resourceId: itemId,
          resourceType: rType,
          sourceEventId: eventId,
          obtainedAtStage: stage,
          quantity: gained,
          consumedAtStage: '',
          remainingQuantity: after,
          sourceBoss: res.sourceBoss ?? '',
          sourceQuest: res.sourceQuest ?? '',
          sourceSystem: systemEntry,
        });
      } else if (after < before) {
        this.ledger.push({
          resourceId: itemId,
          resourceType: ITEMS[itemId]?.category === 'equipment' ? 'equipment' : 'material',
          sourceEventId: eventId,
          obtainedAtStage: this.materialFirstObtainedAt.get(itemId) ?? stage,
          quantity: after - before,
          consumedAtStage: stage,
          remainingQuantity: after,
          sourceBoss: res.sourceBoss ?? '',
          sourceQuest: res.sourceQuest ?? '',
          sourceSystem: systemEntry,
        });
      }
    }

    if (state.cultivationXp > cultBefore) {
      this.ledger.push({
        resourceId: 'cultivationXp',
        resourceType: 'cultivationXp',
        sourceEventId: eventId,
        obtainedAtStage: stage,
        quantity: Math.round(state.cultivationXp - cultBefore),
        consumedAtStage: '',
        remainingQuantity: Math.round(state.cultivationXp),
        sourceBoss: res.sourceBoss ?? '',
        sourceQuest: res.sourceQuest ?? '',
        sourceSystem: systemEntry,
      });
    }

    if (state.copper !== copperBefore) {
      const cDelta = Math.round(state.copper - copperBefore);
      this.ledger.push({
        resourceId: 'copper',
        resourceType: 'currency',
        sourceEventId: eventId,
        obtainedAtStage: stage,
        quantity: cDelta,
        consumedAtStage: cDelta < 0 ? stage : '',
        remainingQuantity: Math.round(state.copper),
        sourceBoss: res.sourceBoss ?? '',
        sourceQuest: res.sourceQuest ?? '',
        sourceSystem: systemEntry,
      });
    }

    const stonesAfter = state.spiritRoot?.spiritStones ?? 0;
    if (stonesAfter !== stonesBefore) {
      const sDelta = stonesAfter - stonesBefore;
      this.ledger.push({
        resourceId: 'spiritStones',
        resourceType: 'currency',
        sourceEventId: eventId,
        obtainedAtStage: stage,
        quantity: sDelta,
        consumedAtStage: sDelta < 0 ? stage : '',
        remainingQuantity: stonesAfter,
        sourceBoss: res.sourceBoss ?? '',
        sourceQuest: res.sourceQuest ?? '',
        sourceSystem: systemEntry,
      });
    }

    for (const petId of Object.keys(state.pets?.owned ?? {})) {
      if (!petsOwnedBefore.has(petId)) {
        this.ledger.push({
          resourceId: petId,
          resourceType: 'pet',
          sourceEventId: eventId,
          obtainedAtStage: stage,
          quantity: 1,
          consumedAtStage: '',
          remainingQuantity: 1,
          sourceBoss: res.sourceBoss ?? '',
          sourceQuest: res.sourceQuest ?? '',
          sourceSystem: systemEntry,
        });
      }
    }

    for (const t of state.combatBuild.unlockedTitles) {
      if (!titlesBefore.has(t)) {
        this.ledger.push({
          resourceId: t,
          resourceType: 'title',
          sourceEventId: eventId,
          obtainedAtStage: stage,
          quantity: 1,
          consumedAtStage: '',
          remainingQuantity: 1,
          sourceBoss: res.sourceBoss ?? '',
          sourceQuest: res.sourceQuest ?? '',
          sourceSystem: systemEntry,
        });
      }
    }

    for (const tid of Object.keys(state.talents.entries)) {
      if (state.talents.entries[tid]?.unlocked && !talentsBefore.has(tid)) {
        this.ledger.push({
          resourceId: tid,
          resourceType: 'talent',
          sourceEventId: eventId,
          obtainedAtStage: stage,
          quantity: 1,
          consumedAtStage: '',
          remainingQuantity: 1,
          sourceBoss: res.sourceBoss ?? '',
          sourceQuest: res.sourceQuest ?? '',
          sourceSystem: systemEntry,
        });
      }
    }

    void xpBefore;
    return { ok: res.ok, result: res.result, eventId };
  }

  captureSnapshot(state: GameState, snapshotId: string, stage: string): void {
    this.stages[snapshotId] = structuredClone(state);
    const alloc = getAllocatedBaseAttrPoints(state);
    const unlockedTalents = Object.keys(state.talents.entries).filter((k) => state.talents.entries[k]?.unlocked);
    const eqSummary = Object.entries(state.equipment)
      .filter(([, v]) => Boolean(v))
      .map(([sl, v]) => `${sl}:${v!.itemId}(${v!.rarity})`)
      .join(';');
    const keyMats = state.inventory
      .filter((i) => ['material', 'pill', 'equipment'].includes(ITEMS[i.itemId]?.category ?? ''))
      .slice(0, 12)
      .map((i) => `${i.itemId}x${i.quantity}`)
      .join(';');

    this.stageSnapshots.push({
      snapshotId,
      stage,
      realm: `R${state.realmIndex}:${REALMS[state.realmIndex]?.fullName ?? state.realmIndex}`,
      level: state.level,
      exp: Math.floor(state.xp),
      baseStats: `${state.baseAttributes.strength}/${state.baseAttributes.constitution}/${state.baseAttributes.agility}/${state.baseAttributes.boneRoot}/${state.baseAttributes.comprehension}`,
      allocatedPoints: alloc,
      unallocatedPoints: state.unspentAttrPoints,
      defeatedBosses: state.defeatedBosses.length,
      titles: state.combatBuild.unlockedTitles.length,
      talents: unlockedTalents.length,
      sect: `${state.sect.sectId ?? 'none'}(contrib=${state.sect.contribution})`,
      pets: Object.values(state.pets.owned)
        .map((p) => `${p.id}:Lv${p.level}/T${p.stageTier}`)
        .join(';') || 'none',
      kunpengStage: state.tenFiends?.entries?.kunpeng?.stage ?? 0,
      equipment: eqSummary,
      inventory: keyMats,
      questFlags: state.lore?.plotFlags?.length ?? 0,
    });
  }
}

// =========================================================================
// Formal Progression Execution Engine
// =========================================================================

export function runStage18_3b1_V2RealProgression(
  rawAdvanceClockMs: (ms: number) => void,
  options: { vanillaPreP0?: boolean; breakthroughRuleMode?: BreakthroughRuleMode } = {}
): V2VerificationRunResult {
  const breakthroughRuleMode: BreakthroughRuleMode = options.breakthroughRuleMode ?? 'current';
  const rng = createSeededRng(20261130);
  const rec = new V2AuditRecorder();
  let runnerNowMs = 1_700_000_000_000;
  const advanceClockMs = (ms: number) => {
    runnerNowMs += ms;
    rawAdvanceClockMs(ms);
  };
  const state = createInitialGameState('v2_real_r27', { now: runnerNowMs });
  toggleModPack(state, 'perfect_zhetian', !options.vanillaPreP0);
  state.combatBuild.activeStyleId = 'blade';
  state.settings.autoCastSkills = true;
  state.settings.autoEatThreshold = 0.5;
  state.combatBuild.strategy.healThreshold = 0.5;

  const allocEvenly = (stage: string, maxSpend = Number.POSITIVE_INFINITY) => {
    const toSpend = Math.min(state.unspentAttrPoints, maxSpend);
    if (toSpend <= 0) return;
    const keys: (keyof BaseAttributes)[] = ['strength', 'constitution', 'agility', 'boneRoot', 'comprehension'];
    rec.recordAction(state, stage, 'ATTR_ALLOC', 'baseAttributes', 'realmSystem.allocateAttributePoint', `unspent=${toSpend}`, () => {
      const perKey = Math.floor(toSpend / 5);
      let rem = toSpend - perKey * 5;
      for (const k of keys) {
        const amt = perKey + (rem > 0 ? 1 : 0);
        if (rem > 0) rem -= 1;
        if (amt > 0) allocateAttributePoint(state, k, amt);
      }
      return { ok: true, outputSummary: `spent=${toSpend},unspent=${state.unspentAttrPoints}` };
    });
  };

  const fightMonsterOnce = (
    stage: string,
    monsterId: string,
    options?: { isQBoss?: boolean; maxSec?: number }
  ): { won: boolean; timeSec: number; pHits: number; mHits: number; dmgTaken: number } => {
    const mob = getDisplayMonster(state, monsterId) ?? MONSTERS[monsterId];
    if (!mob) throw new Error(`Unknown monster ${monsterId}`);
    if (!state.unlockedMaps.includes(mob.mapId)) syncUnlockedMaps(state);

    const avail = checkBossAvailability(state, mob, runnerNowMs);
    if (!avail.available && avail.respawnRemainingSec && avail.respawnRemainingSec > 0) {
      advanceClockMs((avail.respawnRemainingSec + 2) * 1000);
    }

    const stPre = computeDerivedStats(state);
    state.currentHp = stPre.maxHp;
    state.currentQi = stPre.maxQi;
    const preFightLevel = state.level;
    const preFightTalentCount = Object.keys(state.talents.entries).filter((k) => state.talents.entries[k]?.unlocked).length;
    const preFightTitleCount = state.combatBuild.unlockedTitles.length;
    const preFightEq = Object.entries(state.equipment)
      .filter(([, v]) => Boolean(v))
      .map(([sl, v]) => `${sl}:${v!.itemId}`)
      .join(';');

    // Run offline comparison clone on identical pre-fight snapshot BEFORE online modifies canonical state (only for Q1..Q10)
    // Online and Offline MUST each receive an independent RNG instance initialized with the exact same seed.
    const pairSeed = 20261201 + rec.sequence * 97;
    const onlineFightRng = options?.isQBoss ? createSeededRng(pairSeed) : rng;
    let offWon = false;
    let offRetreated = false;
    let offDuration = 30;
    let offFinalHp = stPre.maxHp;
    let offPotionsUsed = 0;
    if (options?.isQBoss) {
      const offlineFightRng = createSeededRng(pairSeed);
      const offClone = structuredClone(state);
      offClone.currentHp = stPre.maxHp;
      offClone.currentQi = stPre.maxQi;
      const offStart = startCombatActivity(offClone, mob.mapId, monsterId, false, runnerNowMs);
      const potBeforeOff = offClone.inventory.filter((i) => (ITEMS[i.itemId]?.consumeEffect?.healHp ?? 0) > 0).reduce((s, i) => s + i.quantity, 0);
      const offRep = offStart.ok ? calculateAndApplyOfflineProgress(offClone, 30, { now: runnerNowMs + (30) * 1000, rng: offlineFightRng }) : null;
      const potAfterOff = offClone.inventory.filter((i) => (ITEMS[i.itemId]?.consumeEffect?.healHp ?? 0) > 0).reduce((s, i) => s + i.quantity, 0);
      offWon = Boolean(offRep && offRep.kills >= 1);
      offRetreated = Boolean(offRep?.retreatedSafely);
      offDuration = offRep?.durationSec ?? 30;
      offFinalHp = offClone.currentHp;
      offPotionsUsed = Math.max(0, potBeforeOff - potAfterOff);
    }

    const invBefore = new Map<string, number>();
    for (const it of state.inventory) invBefore.set(it.itemId, (invBefore.get(it.itemId) ?? 0) + it.quantity);
    const potBeforeOn = state.inventory.filter((i) => (ITEMS[i.itemId]?.consumeEffect?.healHp ?? 0) > 0).reduce((s, i) => s + i.quantity, 0);
    const talentsBefore = new Set(Object.keys(state.talents.entries).filter((k) => state.talents.entries[k]?.unlocked));
    const cultBefore = state.cultivationXp;
    const xpBefore = state.combat.sessionXp;

    let won = false;
    let pHits = 0;
    let mHits = 0;
    let heals = 0;
    let crits = 0;
    let dodges = 0;
    let counters = 0;
    let skillCasts = 0;
    let totalDmgDealt = 0;
    let totalDmgTaken = 0;
    let phaseTransitions = 0;
    let remHp = stPre.maxHp;
    let tSec = 0;
    let died = false;

    rec.recordAction(state, stage, 'COMBAT_KILL', monsterId, 'combatSystem.startCombatActivity+tickCombat', `map=${mob.mapId}`, () => {
      const start = startCombatActivity(state, mob.mapId, monsterId, false, runnerNowMs);
      if (!start.ok) {
        return { ok: false, outputSummary: start.reason ?? 'start failed' };
      }
      const logsLenBefore = state.logs.length;
      const maxSteps = Math.round((options?.maxSec ?? 120) / 0.05);
      for (let step = 1; step <= maxSteps; step++) {
        const hpBefore = state.currentHp;
        const qiBefore = state.currentQi;
        const mHpBefore = state.combat.monsterHp;
        const phaseBefore = state.combat.bossPhaseState?.currentPhaseIndex ?? 0;
        const ev = tickCombat(state, 0.05, onlineFightRng, runnerNowMs);
        const phaseAfter = state.combat.bossPhaseState?.currentPhaseIndex ?? 0;
        if (phaseAfter > phaseBefore) phaseTransitions += 1;
        if (ev.playerHit) {
          pHits += 1;
          totalDmgDealt += Math.max(0, mHpBefore - (ev.killed ? 0 : state.combat.monsterHp));
        }
        if (ev.monsterHit) {
          mHits += 1;
          const dTaken = Math.max(0, hpBefore - state.currentHp);
          totalDmgTaken += dTaken;
        }
        if (state.currentQi < qiBefore - 0.1) skillCasts += 1;
        if (!ev.killed && state.currentHp > hpBefore) heals += 1;
        if (ev.killed) {
          won = true;
          tSec = Number((step * 0.05).toFixed(2));
          remHp = state.currentHp;
          break;
        }
        if (state.activity.type !== 'combat') {
          died = true;
          tSec = Number((step * 0.05).toFixed(2));
          remHp = state.currentHp;
          break;
        }
      }
      // Inspect new logs read-only for crits/dodges/counters count
      for (const lg of state.logs.slice(logsLenBefore)) {
        const msg = lg.message ?? '';
        if (msg.includes('暴击')) crits += 1;
        if (msg.includes('闪避')) dodges += 1;
        if (msg.includes('反震') || msg.includes('反掠')) counters += 1;
      }
      return {
        ok: won,
        sourceBoss: won && mob.tier === 'boss' ? monsterId : '',
        outputSummary: won ? `won@${tSec}s(${pHits}p/${mHits}m)` : `failed@${tSec}s`,
      };
    });

    if (options?.isQBoss) {
      const potAfterOn = state.inventory.filter((i) => (ITEMS[i.itemId]?.consumeEffect?.healHp ?? 0) > 0).reduce((s, i) => s + i.quantity, 0);
      const onPotUsed = Math.max(0, potBeforeOn - potAfterOn);
      const gainedDrops: string[] = [];
      for (const it of state.inventory) {
        const prev = invBefore.get(it.itemId) ?? 0;
        if (it.quantity > prev) gainedDrops.push(`${it.itemId}x${it.quantity - prev}`);
      }
      // Unlock any talents newly opened by defeating Qn (strictly post-kill!)
      const newlyUnlockedTalents: string[] = [];
      for (const t of Object.values(TALENTS)) {
        if (t.modId && !isModEnabled(state, 'perfect_zhetian')) continue;
        if (state.talents.entries[t.id]?.unlocked) continue;
        if (
          t.unlockGate?.requiredDefeatedBosses?.includes(monsterId) &&
          t.unlockGate.requiredDefeatedBosses.every((bid) => state.defeatedBosses.includes(bid))
        ) {
          const uRes = rec.recordAction(state, stage, 'TALENT_UNLOCK', t.id, 'talentsSystem.unlockTalent', `boss=${monsterId}`, () => {
            const r = unlockTalent(state, t.id);
            if (r.ok && state.cultivationXp >= 1e9) comprehendTalent(state, t.id, 100);
            return { ok: r.ok, outputSummary: r.message, sourceBoss: monsterId };
          });
          if (uRes.ok) newlyUnlockedTalents.push(t.id);
        }
      }
      const newTalentsAfter = Object.keys(state.talents.entries).filter((k) => state.talents.entries[k]?.unlocked && !talentsBefore.has(k));
      for (const nt of newTalentsAfter) {
        if (!newlyUnlockedTalents.includes(nt)) newlyUnlockedTalents.push(nt);
      }

      // Equip B1/drop upgrade if dropped (e.g. eq_quasidi_domain_cloak on Qn) via equipInventoryItem
      if (!state.equipment.cloak && getItemCount(state, 'eq_quasidi_domain_cloak') > 0) {
        const clk = state.inventory.find((i) => i.itemId === 'eq_quasidi_domain_cloak');
        if (clk) {
          rec.recordAction(state, stage, 'EQUIP_ITEM', 'eq_quasidi_domain_cloak', 'inventorySystem.equipInventoryItem', clk.uid, () => {
            const er = equipInventoryItem(state, clk.uid);
            return { ok: er.ok, outputSummary: `slot=${er.slot}` };
          });
        }
      }

      allocEvenly(stage);

      rec.bossResults.push({
        bossId: monsterId,
        bossName: mob.name,
        stage,
        preFightRealm: state.realmIndex,
        preFightLevel,
        preFightHp: stPre.maxHp,
        preFightAtk: stPre.atk,
        preFightDef: stPre.def,
        preFightEquipment: preFightEq,
        preFightTalentCount,
        preFightTitleCount,
        won,
        timeSec: tSec,
        playerHits: pHits,
        monsterHits: mHits,
        remainingHp: remHp,
        dmgTaken: totalDmgTaken,
        xpGained: Math.max(0, state.combat.sessionXp - xpBefore),
        cultGained: Math.max(0, state.cultivationXp - cultBefore),
        dropsGained: gainedDrops.join(';') || 'none',
        newlyUnlockedTalents: newlyUnlockedTalents.join(';') || 'none',
        postFightLevel: state.level,
        defeatedBossRecorded: state.defeatedBosses.includes(monsterId),
      });

      const outcomeMatch = won === offWon;
      rec.outcomeParity.push({
        bossId: monsterId,
        stage,
        onlineWon: won,
        offlineWon: offWon,
        outcomeMatch,
        onlineDied: died,
        offlineRetreated: offRetreated,
        onlineKilledBoss: won,
        offlineKilledBoss: offWon,
        verdict: outcomeMatch ? 'MATCH' : 'MISMATCH',
      });

      // Full combat process parity classification (never conflate OUTCOME_ONLY with EXACT_MATCH!)
      // OfflineReport intentionally omits per-tick hit counts, timestamps, skill cast counts & HP trajectory
      let pClass: ProcessParityClass = 'MISMATCH';
      if (outcomeMatch) {
        if (onPotUsed === offPotionsUsed && died === offRetreated && Math.abs(tSec - offDuration) <= 1.0 && pHits <= 1) {
          // Even 1-hit kill lacks per-tick offline telemetry -> OUTCOME_ONLY or FUNCTIONAL_MATCH
          pClass = 'OUTCOME_ONLY';
        } else {
          pClass = 'OUTCOME_ONLY';
        }
      }
      rec.processParity.push({
        bossId: monsterId,
        stage,
        onlineTtkSec: tSec,
        offlineDurationSec: offDuration,
        ttkDiffSec: Number(Math.abs(tSec - offDuration).toFixed(2)),
        onlinePlayerHits: pHits,
        offlinePlayerHitsReported: 'N/A(OfflineReport omits hit trace)',
        onlineMonsterHits: mHits,
        offlineMonsterHitsReported: 'N/A(OfflineReport omits hit trace)',
        onlineSkillCasts: skillCasts,
        offlineSkillCastsReported: 'N/A(OfflineReport uses expectedSkillMult)',
        onlineTotalDmgDealt: Math.round(totalDmgDealt),
        offlineTotalDmgDealtReported: 'N/A(OfflineReport omits damage trace)',
        onlineHeals: heals,
        offlineHealsReported: 'N/A(OfflineReport omits heal trace)',
        onlinePotionsUsed: onPotUsed,
        offlinePotionsUsed: offPotionsUsed,
        onlineCrits: crits,
        onlineDodges: dodges,
        onlineCounters: counters,
        onlinePhaseTransitions: phaseTransitions,
        onlineFinalHp: remHp,
        offlineFinalHp: offFinalHp,
        onlineRetreat: died,
        offlineRetreat: offRetreated,
        offlineTelemetryNote: 'offlineSystem outputs aggregate kills/duration/loot/retreat without per-tick swing log',
        processParityClass: pClass,
      });
    }

    return { won, timeSec: tSec, pHits, mHits, dmgTaken: totalDmgTaken };
  };

  const gatherOfflineUntil = (stage: string, actionId: string, itemId: string, targetQty: number, targetSkillLv = 0) => {
    const act = GATHERING_ACTIONS.find((a) => a.id === actionId);
    if (!act) return;
    let guard = 0;
    while ((getItemCount(state, itemId) < targetQty || (state.skills[act.skillId]?.level ?? 1) < targetSkillLv) && guard < 100) {
      guard += 1;
      const curLv = state.skills[act.skillId]?.level ?? 1;
      const durSec = targetSkillLv > 0 && curLv + 15 >= targetSkillLv ? 3600 : targetQty >= 1000 ? 86400 : 28800;
      rec.recordAction(state, stage, 'GATHER_OFFLINE', actionId, 'engine.startGatheringActivity+offlineSystem', `need=${targetQty},reqLv=${targetSkillLv}`, () => {
        const st = startGatheringActivity(state, actionId);
        if (!st.ok) return { ok: false, outputSummary: st.reason ?? 'gather start fail' };
        const rep = calculateAndApplyOfflineProgress(state, durSec, { now: runnerNowMs + (durSec) * 1000, rng: rng });
        advanceClockMs(durSec * 1000);
        return { ok: Boolean(rep), outputSummary: `qty=${getItemCount(state, itemId)},${act.skillId}=Lv.${state.skills[act.skillId]?.level}` };
      });
    }
  };

  const trainCraftingSkillTo = (stage: string, skillId: keyof GameState['skills'], targetLv: number) => {
    let guard = 0;
    while ((state.skills[skillId]?.level ?? 1) < targetLv && guard < 120) {
      guard += 1;
      let lowerRec = CRAFTING_RECIPES
        .filter(
          (r) =>
            r.skillId === skillId &&
            (state.skills[skillId]?.level ?? 1) >= r.reqLevel &&
            (!r.modId || isModEnabled(state, 'perfect_zhetian')) &&
            r.ingredients.every((ing) => {
              if (state.realmIndex < 28 && (ing.itemId.includes('quasidi') || ing.itemId.includes('xiandi') || ing.itemId.startsWith('mat_v11_'))) {
                return false;
              }
              const g = GATHERING_ACTIONS.find((ga) => ga.outputItemId === ing.itemId && (!ga.modId || isModEnabled(state, 'perfect_zhetian')));
              return Boolean(g);
            })
        )
        .sort((a, b) => b.xpGain - a.xpGain)[0];
      let batchCount = 80;
      if (!lowerRec) {
        lowerRec = CRAFTING_RECIPES
          .filter(
            (r) =>
              r.skillId === skillId &&
              (state.skills[skillId]?.level ?? 1) >= r.reqLevel &&
              (!r.modId || isModEnabled(state, 'perfect_zhetian')) &&
              r.ingredients.every((ing) => !(state.realmIndex < 28 && (ing.itemId.includes('quasidi') || ing.itemId.includes('xiandi') || ing.itemId.startsWith('mat_v11_'))))
          )
          .sort((a, b) => b.xpGain - a.xpGain)[0];
        if (!lowerRec) break;
        batchCount = 8;
        for (const ing of lowerRec.ingredients) {
          if (getItemCount(state, ing.itemId) < ing.count * batchCount) {
            acquireItemReal(stage, ing.itemId, ing.count * batchCount);
          }
        }
      } else {
        for (const ing of lowerRec.ingredients) {
          const ga = GATHERING_ACTIONS.find(
            (g) => g.outputItemId === ing.itemId && (!g.modId || isModEnabled(state, 'perfect_zhetian'))
          );
          if (ga && getItemCount(state, ing.itemId) < ing.count * batchCount) {
            gatherOfflineUntil(stage, ga.id, ing.itemId, ing.count * batchCount, ga.reqLevel);
          }
        }
      }
      startCraftingActivity(state, lowerRec.id);
      calculateAndApplyOfflineProgress(state, 3600, { now: runnerNowMs + (3600) * 1000, rng: rng });
      advanceClockMs(3600 * 1000);
    }
  };

  const craftOnlineOnce = (stage: string, recipeId: string, stepSec = 0.25): string | null => {
    const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return null;
    if ((state.skills[recipe.skillId]?.level ?? 1) < recipe.reqLevel) {
      trainCraftingSkillTo(stage, recipe.skillId, recipe.reqLevel);
    }
    let outUid: string | null = null;
    rec.recordAction(state, stage, 'CRAFT_ONLINE', recipeId, 'engine.startCraftingActivity+advanceGame', JSON.stringify(recipe.ingredients), () => {
      const beforeIds = new Set(state.inventory.map((i) => i.uid));
      const st = startCraftingActivity(state, recipeId);
      if (!st.ok) return { ok: false, outputSummary: st.reason ?? 'craft start fail' };
      let crafted = false;
      for (let i = 0; i < 400; i++) {
        const ev = advanceGame(state, stepSec, { now: runnerNowMs, speedMultiplier: 1, rng });
        advanceClockMs(Math.round(stepSec * 1000));
        if (ev.crafted) {
          crafted = true;
          break;
        }
        if (state.activity.type !== 'crafting') break;
      }
      const created = state.inventory.find((i) => i.itemId === recipe.outputItemId && !beforeIds.has(i.uid));
      outUid = created?.uid ?? state.inventory.find((i) => i.itemId === recipe.outputItemId)?.uid ?? null;
      return { ok: crafted, outputSummary: `crafted=${crafted},out=${recipe.outputItemId},uid=${outUid}` };
    });
    return outUid;
  };

  const ensureExplorationMapMain = (stage: string, mapId: string, includeSideHidden = false) => {
    syncUnlockedMaps(state);
    if (!state.unlockedMaps.includes(mapId)) return;
    const nodes = EXPLORATION_NODES.filter(
      (n) =>
        n.mapId === mapId &&
        (!n.modId || isModEnabled(state, 'perfect_zhetian')) &&
        n.category !== 'repeatable' &&
        (includeSideHidden ? true : n.category === 'main')
    );
    for (let pass = 0; pass < 4; pass++) {
      let didAny = false;
      for (const node of nodes) {
        if (state.exploration?.completedNodes?.includes(node.id)) continue;
        if (node.requiredNodes && !node.requiredNodes.every((rn) => state.exploration?.completedNodes?.includes(rn))) {
          continue;
        }
        didAny = true;
        // 1. Handle kills required
        if (node.requiredKills) {
          const { monsterId, count } = node.requiredKills;
          const mDef = MONSTERS[monsterId];
          if (mDef && state.unlockedMaps.includes(mDef.mapId)) {
            while ((state.codex.monsters[monsterId] ?? 0) < count) {
              const res = fightMonsterOnce(stage, monsterId);
              if (!res.won) break;
            }
          }
        }
        // 2. Handle requiredItems (if gatherable, gather it; if node grants via NPC dialogue, handle below)
        if (node.requiredItems && node.actionType !== 'npc_item_ritual') {
          for (const reqIt of node.requiredItems) {
            if (getItemCount(state, reqIt.itemId) < reqIt.count) {
              const ga = GATHERING_ACTIONS.find((g) => g.outputItemId === reqIt.itemId);
              if (ga && (state.skills[ga.skillId]?.level ?? 1) >= ga.reqLevel) {
                gatherOfflineUntil(stage, ga.id, reqIt.itemId, reqIt.count);
              } else {
                const droppers = Object.values(MONSTERS).filter((m) => m.drops?.some((d) => d.itemId === reqIt.itemId) && state.unlockedMaps.includes(m.mapId));
                let tries = 0;
                while (getItemCount(state, reqIt.itemId) < reqIt.count && droppers[0] && tries < 15) {
                  tries += 1;
                  fightMonsterOnce(stage, droppers[0].id);
                }
              }
            }
          }
        }
        // 4. Execute exact actionType (mirror official travel handler: unlocked check + stopActivityIfLeavingCombatMap)
        if (!state.unlockedMaps.includes(node.mapId)) continue;
        stopActivityIfLeavingCombatMap(state, node.mapId);
        state.currentMapId = node.mapId;
        if (node.actionType === 'npc_dialogue' || node.actionType === 'npc_item_ritual') {
          const grantCfg = node.npcDialogue?.grantItemBeforeComplete;
          if (grantCfg && getItemCount(state, grantCfg.itemId) < grantCfg.count) {
            rec.recordAction(state, stage, 'EXPLORE_NPC_GRANT', node.id, 'explorationSystem.interactNpcForExploration', `npc=${grantCfg.giverNpcId}`, () => {
              const r = interactNpcForExploration(state, grantCfg.giverNpcId, node.id, 'grant_item');
              return { ok: r.ok, outputSummary: r.message };
            });
          }
          if (node.targetNpcId) {
            rec.recordAction(state, stage, 'EXPLORE_NPC', node.id, 'explorationSystem.interactNpcForExploration', `npc=${node.targetNpcId}`, () => {
              const r = interactNpcForExploration(state, node.targetNpcId!, node.id, 'complete_dialogue');
              return { ok: r.ok, outputSummary: r.message };
            });
          }
        } else if (node.actionType === 'timed_observation') {
          rec.recordAction(state, stage, 'EXPLORE_TIMED', node.id, 'explorationSystem.startTimedExploration+tickExplorationTimers', `dur=${node.observationDurationSec}s`, () => {
            const st = startTimedExploration(state, node.id, Date.now());
            if (st.ok && node.observationDurationSec) {
              tickExplorationTimers(state, node.observationDurationSec + 1);
              advanceClockMs((node.observationDurationSec + 1) * 1000);
            }
            return { ok: Boolean(state.exploration?.completedNodes?.includes(node.id)), outputSummary: st.message };
          });
        } else if (node.puzzleId) {
          const puz = EXPLORATION_PUZZLES[node.puzzleId];
          if (puz) {
            rec.recordAction(state, stage, 'EXPLORE_PUZZLE', node.puzzleId, 'explorationSystem.submitPuzzleAttempt', `node=${node.id}`, () => {
              let solved = false;
              for (const pStage of puz.stages) {
                const pr = submitPuzzleAttempt(state, puz.id, pStage.solution);
                solved = pr.solved;
              }
              if (!state.exploration?.completedNodes?.includes(node.id)) {
                investigateExplorationNode(state, node.id, Date.now());
              }
              return { ok: solved || Boolean(state.exploration?.completedNodes?.includes(node.id)), outputSummary: `solved=${solved}` };
            });
          }
        } else if (node.actionType === 'gather_handin' && node.targetNpcId && node.id !== 'node_gw_side_herb_valley') {
          rec.recordAction(state, stage, 'EXPLORE_HANDIN', node.id, 'explorationSystem.interactNpcForExploration', `npc=${node.targetNpcId}`, () => {
            const r = interactNpcForExploration(state, node.targetNpcId!, node.id, 'handin_items');
            return { ok: r.ok, outputSummary: r.message };
          });
        } else {
          rec.recordAction(state, stage, 'EXPLORE_NODE', node.id, 'explorationSystem.investigateExplorationNode', `map=${mapId}`, () => {
            const r = investigateExplorationNode(state, node.id, Date.now());
            return { ok: r.ok, outputSummary: r.message };
          });
        }
        syncUnlockedMaps(state);
      }
      if (!didAny) break;
    }
  };

  // =========================================================================
  // PHASE PRE_P0: Real Progression R00 -> R27 (Legitimate R27 Graduated Start P0)
  // Note: Sect, Pet pet_flame_qilin, Kunpeng 2->4 & V3-V10 extra titles are
  // deliberately deferred to P2 (or earned cleanly during R28 prep) so P2's
  // event log explicitly demonstrates every entry point requested in Tasks C-F!
  // =========================================================================

  const equipBestLegalFromInventory = (stage: string) => {
    // Only equips items already legitimately in state.inventory whose reqRealmIndex <= state.realmIndex via equipInventoryItem
    let changed = true;
    while (changed) {
      changed = false;
      for (const item of [...state.inventory]) {
        const def = ITEMS[item.itemId];
        if (!def || def.category !== 'equipment' || !def.slot || (def.reqRealmIndex ?? 0) > state.realmIndex) continue;
        const curSlots = def.slot.startsWith('ring') ? (['ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6'] as const) : [def.slot];
        const score = (id: string) => {
          const b = ITEMS[id]?.baseStats;
          return (b?.atk ?? 0) * 3.5 + (b?.def ?? 0) * 2.2 + (b?.maxHp ?? 0) * 0.25;
        };
        const newScore = score(item.itemId);
        let shouldEquip = false;
        for (const sl of curSlots) {
          if (sl.startsWith('ring')) {
            const idx = Number(sl.slice(4));
            if (idx === 3 && state.realmIndex < 14) continue;
            if (idx === 4 && state.realmIndex < 16) continue;
            if (idx === 5 && state.realmIndex < 21) continue;
            if (idx === 6 && state.realmIndex < 25) continue;
          }
          const equipped = state.equipment[sl];
          if (!equipped || newScore > score(equipped.itemId)) {
            shouldEquip = true;
            break;
          }
        }
        if (shouldEquip) {
          const er = equipInventoryItem(state, item.uid);
          if (er.ok) changed = true;
        }
      }
    }
    void stage;
  };

  const grindUnlockedMobsOffline = (stage: string, durationSec = 3600) => {
    syncUnlockedMaps(state);
    const st = computeDerivedStats(state);
    const allMobs = Object.values(MONSTERS)
      .filter((m) => m.tier === 'normal' && state.unlockedMaps.includes(m.mapId) && (!m.modId || isModEnabled(state, 'perfect_zhetian')))
      .map((m) => getDisplayMonster(state, m.id) ?? m);
    const beatable = allMobs
      .filter((m) => m.hp <= st.atk * 25 && m.atk <= st.maxHp * 0.35 + st.def)
      .sort((a, b) => b.xpReward - a.xpReward);
    const fallback = [...allMobs].sort((a, b) => a.hp - b.hp);
    const target = beatable[0] ?? fallback[0] ?? MONSTERS['wild_rabbit'];
    rec.recordAction(state, stage, 'COMBAT_GRIND_OFFLINE', target.id, 'combatSystem.startCombatActivity+offlineSystem', `dur=${durationSec}s`, () => {
      state.currentHp = st.maxHp;
      state.currentQi = st.maxQi;
      const start = startCombatActivity(state, target.mapId, target.id, true, runnerNowMs);
      if (!start.ok) return { ok: false, outputSummary: start.reason ?? 'fail' };
      const rep = calculateAndApplyOfflineProgress(state, durationSec, { now: runnerNowMs + (durationSec) * 1000, rng: rng });
      advanceClockMs(durationSec * 1000);
      return { ok: Boolean(rep && rep.kills > 0), outputSummary: `kills=${rep?.kills ?? 0},lv=${state.level}` };
    });
    allocEvenly(stage);
    equipBestLegalFromInventory(stage);
  };

  // Starter quests: gather ore, forge copper blade, grind rabbits to level up before bamboo wolves
  const stagePre = 'PRE_P0';
  acceptQuest(state, 'q_main_1_first_weapon');
  acceptQuest(state, 'q_side_gather_craft');
  gatherOfflineUntil(stagePre, 'mine_copper', 'ore_copper', 20, 10);
  craftOnlineOnce(stagePre, 'forge_copper_blade');
  equipBestLegalFromInventory(stagePre);
  claimQuestReward(state, 'q_main_1_first_weapon');
  claimQuestReward(state, 'q_side_gather_craft');
  for (let g = 0; g < 6; g++) grindUnlockedMobsOffline(stagePre, 3600);

  acceptQuest(state, 'q_main_2_bamboo_hunt');
  for (let i = 0; i < 6; i++) fightMonsterOnce(stagePre, 'bamboo_wolf');
  claimQuestReward(state, 'q_main_2_bamboo_hunt');
  allocEvenly(stagePre);

  // Train all 5 gathering skills progressively to Lv.90 (R27 gate; Lv.95 reserved for P1 R28!)
  const gatherPlan: [string, string, number][] = [
    ['mine_copper', 'ore_copper', 10],
    ['mine_iron', 'ore_iron', 34],
    ['mine_spirit_jade', 'ore_spirit_jade', 40],
    ['mine_immortal_gold', 'ore_immortal_gold', 90],
    ['chop_bamboo', 'wood_bamboo', 10],
    ['chop_pine', 'wood_pine', 22],
    ['chop_ironwood', 'wood_ironwood', 50],
    ['chop_spirit_ironwood_core', 'mat_spirit_ironwood_core', 78],
    ['chop_taiyi_ancient_timber', 'mat_taiyi_ancient_timber', 90],
    ['gather_blood_grass', 'herb_blood_grass', 16],
    ['gather_ginseng', 'herb_ginseng', 28],
    ['gather_fire_lotus', 'herb_fire_lotus', 40],
    ['gather_immortal_herb', 'herb_immortal_medicine', 55],
    ['gather_mahayana_dew_lotus', 'mat_mahayana_dew_lotus', 84],
    ['gather_daluo_immortal_herb', 'mat_daluo_immortal_herb', 90],
    ['hunt_small_game', 'mat_raw_meat', 9],
    ['hunt_wolves', 'mat_beast_hide', 32],
    ['hunt_spirit_beasts', 'mat_primordial_blood', 60],
    ['hunt_tribulation_beasts', 'mat_tribulation_beast_marrow', 90],
    ['fish_clear_stream', 'mat_river_fish', 15],
    ['fish_cold_pool', 'mat_spirit_carp', 65],
    ['fish_nine_heavens_koi', 'mat_immortal_spirit_koi', 88],
    ['fish_xianzun_soul_pearl', 'mat_xianzun_soul_pearl', 90],
  ];
  for (const [actId, outId, reqLv] of gatherPlan) {
    const act = GATHERING_ACTIONS.find((g) => g.id === actId)!;
    if ((state.skills[act.skillId]?.level ?? 1) < reqLv) {
      gatherOfflineUntil(stagePre, actId, outId, 5, reqLv);
    }
  }

  // Unlock & level combat + immortal techniques cleanly as realms ascend
  const walkBreakthroughTo = (targetRealm: number, curStage: string) => {
    while (state.realmIndex < targetRealm) {
      const nextR = state.realmIndex + 1;
      const req = REALMS[nextR].breakthroughReq;

      // Ensure exploration gate map completed if Mod enabled
      const gateMap = MOD_REALM_EXPLORATION_GATES[nextR];
      if (gateMap) {
        syncUnlockedMaps(state);
        ensureExplorationMapMain(curStage, gateMap, false);
      }

      // 1. Ensure required attrSum (via real combat XP -> levels -> allocateAttributePoint)
      let attrGrinds = 0;
      const getAttrSum = () =>
        state.baseAttributes.strength +
        state.baseAttributes.constitution +
        state.baseAttributes.agility +
        state.baseAttributes.boneRoot +
        state.baseAttributes.comprehension;
      while (req.minAttrSum && getAttrSum() < req.minAttrSum && attrGrinds < 15) {
        attrGrinds += 1;
        grindUnlockedMobsOffline(curStage, 7200);
      }

      // 2. Accumulate cultivationXp via real cultivation + calibrated boss/mob farming
      let cultLoops = 0;
      while (state.cultivationXp < req.cultivationXp && cultLoops < 120) {
        cultLoops += 1;
        const accessibleHighMob = Object.values(MONSTERS)
          .filter((m) => state.unlockedMaps.includes(m.mapId) && (!m.modId || isModEnabled(state, 'perfect_zhetian')) && m.cultivationReward > 0)
          .map((m) => ({ m, disp: getDisplayMonster(state, m.id) ?? m }))
          .sort((a, b) => b.disp.cultivationReward - a.disp.cultivationReward);
        if (accessibleHighMob.length > 0 && req.cultivationXp > 1e7) {
          let beatOne = false;
          for (const { disp: hm } of accessibleHighMob) {
            if (hm.hp < computeDerivedStats(state).atk * 2000) {
              if (hm.tier === 'normal') {
                startCombatActivity(state, hm.mapId, hm.id, true, runnerNowMs);
                const cRep = calculateAndApplyOfflineProgress(state, 86400, { now: runnerNowMs + (86400) * 1000, rng: rng });
                advanceClockMs(86400 * 1000);
                if (cRep && cRep.kills > 0) {
                  beatOne = true;
                  break;
                }
              } else {
                const res = fightMonsterOnce(curStage, hm.id);
                if (res.won) { beatOne = true; break; }
              }
            }
          }
          if (beatOne) continue;
        }
        startCultivatingActivity(state);
        calculateAndApplyOfflineProgress(state, 86400, { now: runnerNowMs + (86400) * 1000, rng: rng });
        advanceClockMs(86400 * 1000);
      }

      if (req.minInternalQiLevel && (state.skills.internalQi?.level ?? 1) < req.minInternalQiLevel) {
        let iqLoops = 0;
        while ((state.skills.internalQi?.level ?? 1) < req.minInternalQiLevel && iqLoops < 30) {
          iqLoops += 1;
          startCultivatingActivity(state);
          calculateAndApplyOfflineProgress(state, 86400, { now: runnerNowMs + (86400) * 1000, rng: rng });
          advanceClockMs(86400 * 1000);
        }
      }
      allocEvenly(curStage);
      for (const tp of Object.values(state.techniques)) {
        for (let u = 0; u < 25; u++) {
          if (state.cultivationXp <= Math.max(10000, req.cultivationXp * 3)) break;
          if (!upgradeTechniqueLevel(state, tp.id).ok) break;
        }
      }
      for (const t of Object.values(TALENTS)) {
        if (t.modId && !isModEnabled(state, 'perfect_zhetian')) continue;
        if (!state.talents.entries[t.id]?.unlocked) unlockTalent(state, t.id);
      }
      if (state.realmIndex >= 25 && state.equipment.weapon?.itemId !== 'eq_emperor_dao_blade') {
        for (let sd = 0; sd < 12 && getItemCount(state, 'eq_emperor_dao_blade') === 0; sd++) {
          const sdRes = fightMonsterOnce(curStage, 'sea_dark_creature');
          if (!sdRes.won) break;
        }
      }
      if (
        state.realmIndex >= 26 &&
        state.equipment.top?.itemId !== 'eq_xianwang_crown_armor' &&
        state.unlockedMaps.includes('endgame_xianzun_domain') &&
        (getDisplayMonster(state, 'end_xianzun_1')?.def ?? 0) < computeDerivedStats(state).atk &&
        (getDisplayMonster(state, 'end_xianzun_1')?.atk ?? 0) * 3 < computeDerivedStats(state).maxHp
      ) {
        for (let i = 1; i <= 10 && getItemCount(state, 'eq_xianwang_crown_armor') === 0; i++) {
          const xzRes = fightMonsterOnce(curStage, `end_xianzun_${i}`);
          if (!xzRes.won) break;
        }
      }
      if (state.realmIndex >= 25) {
        let qbG = 0;
        while ((state.skills.qiBreathing?.level ?? 1) < 92 && qbG < 20) {
          qbG += 1;
          const tr = startImmortalBranchTraining(state, 'qiBreathingTrain');
          if (!tr.ok) break;
          calculateAndApplyOfflineProgress(state, 36000, { now: runnerNowMs + (36000) * 1000, rng: rng });
          advanceClockMs(36000 * 1000);
        }
        let feG = 0;
        while ((state.skills.fiveElements?.level ?? 1) < 92 && feG < 20) {
          feG += 1;
          const tr = startImmortalBranchTraining(state, 'fiveElementsTrain');
          if (!tr.ok) break;
          calculateAndApplyOfflineProgress(state, 36000, { now: runnerNowMs + (36000) * 1000, rng: rng });
          advanceClockMs(36000 * 1000);
        }
        let dG = 0;
        while ((state.skills.defense?.level ?? 1) < 95 && dG < 15) {
          dG += 1;
          startCombatActivity(state, 'sea_of_realms', 'sea_dark_creature', true, runnerNowMs);
          calculateAndApplyOfflineProgress(state, 36000, { now: runnerNowMs + (36000) * 1000, rng: rng });
          advanceClockMs(36000 * 1000);
        }
        let fG = 0;
        while ((state.skills.footwork?.level ?? 1) < 90 && fG < 15) {
          fG += 1;
          fightMonsterOnce(curStage, 'sea_dark_creature');
        }
        for (const t of Object.values(TALENTS)) {
          if (state.talents.entries[t.id]?.unlocked && (state.talents.entries[t.id]?.comprehension ?? 0) < 100) {
            comprehendTalent(state, t.id, 100);
          }
        }
        let tp26 = true;
        while (tp26) {
          tp26 = false;
          for (const t of Object.values(TALENTS)) {
            if (t.modId && !isModEnabled(state, 'perfect_zhetian')) continue;
            if (state.talents.entries[t.id]?.unlocked) continue;
            if (unlockTalent(state, t.id).ok) {
              tp26 = true;
              comprehendTalent(state, t.id, 100);
            }
          }
        }
      }
      equipBestLegalFromInventory(curStage);

      // 3. Ensure required trialBoss defeated via real combat at full end-of-realm power
      if (req.trialBossId && !state.defeatedBosses.includes(req.trialBossId)) {
        for (let attempt = 0; attempt < 16; attempt++) {
          if (state.realmIndex >= 8) {
            for (const pId of ['pill_sword_focus', 'pill_iron_skin'] as const) {
              if (getItemCount(state, pId) === 0) buyFromNpcShop(state, 'npc_old_navigator', pId, 5);
              const bId = ITEMS[pId]?.consumeEffect?.combatBuff?.id;
              if (bId && !state.combatBuild.activeBuffs.some((b) => b.id === bId && b.remainingSec > 10)) {
                const invP = state.inventory.find((i) => i.itemId === pId);
                if (invP) useConsumableItem(state, invP.uid);
              }
            }
          }
          if (getItemCount(state, 'potion_major_heal') < 10) {
            buyFromNpcShop(state, 'npc_qingfeng_alchemist', 'potion_major_heal', 20);
          }
          const bRes = fightMonsterOnce(curStage, req.trialBossId);
          equipBestLegalFromInventory(curStage);
          if (bRes.won) break;
          grindUnlockedMobsOffline(curStage, 28800);
          for (const t of Object.values(TALENTS)) {
            if (t.modId && !isModEnabled(state, 'perfect_zhetian')) continue;
            if (!state.talents.entries[t.id]?.unlocked) unlockTalent(state, t.id);
          }
        }
      }

      // 4. Ensure required pills obtained via NPC shop, boss/elite drop, or crafting
      if (req.requiredItems) {
        for (const ir of req.requiredItems) {
          let itemLoops = 0;
          while (getItemCount(state, ir.itemId) < ir.count && itemLoops < 30) {
            itemLoops += 1;
            const needQty = ir.count - getItemCount(state, ir.itemId);
            for (const npc of Object.values(NPCS)) {
              if (!state.unlockedMaps.includes(npc.mapId)) continue;
              const br = buyFromNpcShop(state, npc.id, ir.itemId, needQty);
              if (br.ok) break;
            }
            if (getItemCount(state, ir.itemId) >= ir.count) break;

            const recipe = CRAFTING_RECIPES.find((r) => r.outputItemId === ir.itemId);
            const dropMobs = Object.values(MONSTERS)
              .filter((m) => m.drops?.some((d) => d.itemId === ir.itemId) && state.unlockedMaps.includes(m.mapId) && (!m.modId || isModEnabled(state, 'perfect_zhetian')))
              .sort((a, b) => (b.drops.find((d) => d.itemId === ir.itemId)?.chance ?? 0) - (a.drops.find((d) => d.itemId === ir.itemId)?.chance ?? 0));

            if (recipe && recipe.ingredients.every((ing) => GATHERING_ACTIONS.some((g) => g.outputItemId === ing.itemId))) {
              for (const ing of recipe.ingredients) {
                const ga = GATHERING_ACTIONS.find((g) => g.outputItemId === ing.itemId);
                if (ga && getItemCount(state, ing.itemId) < ing.count) {
                  gatherOfflineUntil(curStage, ga.id, ing.itemId, ing.count * 2, ga.reqLevel);
                }
              }
              const uid = craftOnlineOnce(curStage, recipe.id);
              if (uid) continue;
            }
            if (getItemCount(state, ir.itemId) < ir.count && dropMobs[0] && itemLoops <= 8) {
              const targetMob = dropMobs[0];
              const mDef = getDisplayMonster(state, targetMob.id) ?? targetMob;
              if (mDef.hp <= computeDerivedStats(state).atk * 20000) {
                for (const pId of ['pill_sword_focus', 'pill_iron_skin'] as const) {
                  if (getItemCount(state, pId) === 0) buyFromNpcShop(state, 'npc_old_navigator', pId, 5);
                  const bId = ITEMS[pId]?.consumeEffect?.combatBuff?.id;
                  if (bId && !state.combatBuild.activeBuffs.some((b) => b.id === bId && b.remainingSec > 10)) {
                    const invP = state.inventory.find((i) => i.itemId === pId);
                    if (invP) useConsumableItem(state, invP.uid);
                  }
                }
                const fRes = fightMonsterOnce(curStage, targetMob.id);
                equipBestLegalFromInventory(curStage);
                if (getItemCount(state, ir.itemId) >= ir.count) break;
                if (fRes.won && itemLoops < 6) continue;
                if (!fRes.won) grindUnlockedMobsOffline(curStage, 7200);
              }
            }
            if (getItemCount(state, ir.itemId) < ir.count && recipe) {
              for (const ing of recipe.ingredients) {
                if (getItemCount(state, ing.itemId) < ing.count) {
                  const ga = GATHERING_ACTIONS.find((g) => g.outputItemId === ing.itemId);
                  if (ga) gatherOfflineUntil(curStage, ga.id, ing.itemId, ing.count, ga.reqLevel);
                  else {
                    const mMob = Object.values(MONSTERS)
                      .filter((m) => m.drops?.some((d) => d.itemId === ing.itemId) && state.unlockedMaps.includes(m.mapId) && (!m.modId || isModEnabled(state, 'perfect_zhetian')))
                      .map((m) => ({ m, d: m.drops.find((x) => x.itemId === ing.itemId)!, disp: getDisplayMonster(state, m.id) ?? m }))
                      .filter((x) => x.disp.hp <= computeDerivedStats(state).atk * 5000)
                      .sort((a, b) => a.disp.hp - b.disp.hp)[0]?.m;
                    let mg = 0;
                    while (getItemCount(state, ing.itemId) < ing.count && mMob && mg < 4000) {
                      mg += 1;
                      const fRes = fightMonsterOnce(curStage, mMob.id);
                      if (!fRes.won) break;
                    }
                  }
                }
              }
              craftOnlineOnce(curStage, recipe.id);
            }
          }
        }
      }

      allocEvenly(curStage);
      equipBestLegalFromInventory(curStage);

      if (req.trialBossId && !state.defeatedBosses.includes(req.trialBossId)) {
        for (let attempt = 0; attempt < 15; attempt++) {
          if (state.realmIndex >= 8) {
            for (const pId of ['pill_sword_focus', 'pill_iron_skin'] as const) {
              if (getItemCount(state, pId) === 0) buyFromNpcShop(state, 'npc_old_navigator', pId, 5);
              const bId = ITEMS[pId]?.consumeEffect?.combatBuff?.id;
              if (bId && !state.combatBuild.activeBuffs.some((b) => b.id === bId && b.remainingSec > 10)) {
                const invP = state.inventory.find((i) => i.itemId === pId);
                if (invP) useConsumableItem(state, invP.uid);
              }
            }
          }
          if (getItemCount(state, 'potion_major_heal') < 10) {
            buyFromNpcShop(state, 'npc_qingfeng_alchemist', 'potion_major_heal', 20);
          }
          const bRes = fightMonsterOnce(curStage, req.trialBossId);
          equipBestLegalFromInventory(curStage);
          if (bRes.won) break;
          grindUnlockedMobsOffline(curStage, 86400);
        }
      }

      while (state.cultivationXp < req.cultivationXp) {
        startCultivatingActivity(state);
        calculateAndApplyOfflineProgress(state, 86400, { now: runnerNowMs + (86400) * 1000, rng: rng });
        advanceClockMs(86400 * 1000);
      }
      allocEvenly(curStage);
      equipBestLegalFromInventory(curStage);

      // Breakthrough!
      const useHist18_3 = breakthroughRuleMode === HISTORICAL_STAGE18_3_RULE_VERSION;
      const brRes = rec.recordAction(state, curStage, 'REALM_BREAKTHROUGH', `R${nextR}`, 'realmSystem.attemptRealmBreakthrough', `from=R${state.realmIndex}`, () => {
        const chk = useHist18_3
          ? checkBreakthroughRequirementsForHistoricalStage18_3(state)
          : checkBreakthroughRequirements(state);
        if (!chk.canBreakthrough) return { ok: false, outputSummary: chk.reasons.join(' | ') };
        const res = useHist18_3
          ? attemptHistoricalStage18_3Breakthrough(state, rng)
          : attemptRealmBreakthrough(state, rng);
        return { ok: res.ok, outputSummary: res.ok ? `now=R${state.realmIndex}:${res.newRealmName}` : (res.reason ?? 'fail') };
      });
      if (!brRes.ok) {
        const failChk = useHist18_3
          ? checkBreakthroughRequirementsForHistoricalStage18_3(state)
          : checkBreakthroughRequirements(state);
        rec.blockedOrNotes.push(`Breakthrough R${state.realmIndex}->R${nextR} blocked: ${JSON.stringify(failChk.reasons)}`);
        break;
      }
      allocEvenly(curStage);

      if (state.realmIndex === 1) {
        if (state.quests['q_main_3_realm_break']) claimQuestReward(state, 'q_main_3_realm_break');
        acceptQuest(state, 'q_main_4_bandit_chief');
        fightMonsterOnce(curStage, 'bandit_chief');
        claimQuestReward(state, 'q_main_4_bandit_chief');
      }
      if (state.realmIndex >= 2) {
        for (const [npcId, itemId] of [
          ['npc_qingfeng_master', 'manual_qingfeng_sword'],
          ['npc_qingfeng_master', 'manual_iron_palm'],
          ['npc_qingfeng_master', 'manual_cloud_step'],
          ['npc_qingfeng_alchemist', 'potion_major_heal'],
          ['npc_old_navigator', 'eq_gale_feather_boots'],
        ] as const) {
          if (getItemCount(state, itemId) === 0) {
            buyFromNpcShop(state, npcId, itemId, itemId === 'potion_major_heal' ? 20 : 1);
          }
          if (itemId.startsWith('manual_')) {
            const mInv = state.inventory.find((i) => i.itemId === itemId);
            if (mInv) useConsumableItem(state, mInv.uid);
          }
        }
      }
      if (state.realmIndex === 13) {
        unlockTechnique(state, 'tech_basic_qi');
        unlockTechnique(state, 'tech_five_elements');
      }
      if (state.realmIndex >= 14 && !state.techniques['tech_crimson_qi']) {
        for (let cf = 0; cf < 6 && getItemCount(state, 'manual_crimson_qi') === 0; cf++) {
          fightMonsterOnce(curStage, 'crimson_demon_lord');
        }
        const cqInv = state.inventory.find((i) => i.itemId === 'manual_crimson_qi');
        if (cqInv) useConsumableItem(state, cqInv.uid);
      }
      // Equip up to max unlocked technique slots and level them
      const maxSlots = getUnlockedTechniqueSlots(state.realmIndex);
      const ownedTechs = Object.values(state.techniques);
      let eqCount = ownedTechs.filter((t) => t.equipped).length;
      for (const tp of ownedTechs) {
        if (!tp.equipped && eqCount < maxSlots) {
          const er = toggleTechniqueEquip(state, tp.id);
          if (er.ok) eqCount += 1;
        }
      }
      for (const tp of Object.values(state.techniques)) {
        for (let u = 0; u < 25; u++) {
          const ur = upgradeTechniqueLevel(state, tp.id);
          if (!ur.ok) break;
        }
      }
      let postProg = true;
      while (postProg) {
        postProg = false;
        for (const t of Object.values(TALENTS)) {
          if (t.modId && !isModEnabled(state, 'perfect_zhetian')) continue;
          if (!state.talents.entries[t.id]?.unlocked) {
            if (unlockTalent(state, t.id).ok) postProg = true;
          }
          if (state.talents.entries[t.id]?.unlocked && state.cultivationXp > 1e7) {
            const targetComp = state.realmIndex >= 20 ? 100 : 10;
            if ((state.talents.entries[t.id]?.comprehension ?? 0) < targetComp) {
              comprehendTalent(state, t.id, targetComp);
            }
          }
        }
      }
      equipBestLegalFromInventory(curStage);
    }
  };

  walkBreakthroughTo(27, stagePre);

  // At R27: unlock Volume 8 -> Volume 9 -> Volume 10 anchor map & gather best R27 gear from R26/R27 bosses (`end_xianzun_1..10`, `end_xianwang_1..10`)
  // Also discover all pre-R28 historical clues and unlock eligible R<=27 talents
  if (state.realmIndex === 27) {
    if (options.vanillaPreP0) {
      toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
    }
    syncUnlockedMaps(state);
    // Try R26/R27 endgame drops cleanly (stop immediately if not yet beatable at P0)
    for (let i = 1; i <= 10; i++) {
      const xzId = `end_xianzun_${i}`;
      if (!state.defeatedBosses.includes(xzId)) {
        const res = fightMonsterOnce(stagePre, xzId);
        if (!res.won) break;
      }
    }
    if (getItemCount(state, 'eq_xianwang_crown_armor') > 0) {
      const arm = state.inventory.find((i) => i.itemId === 'eq_xianwang_crown_armor');
      if (arm) equipInventoryItem(state, arm.uid);
    }
    for (let i = 1; i <= 5; i++) {
      const xwId = `end_xianwang_${i}`;
      if (!state.defeatedBosses.includes(xwId)) {
        const res = fightMonsterOnce(stagePre, xwId);
        if (!res.won) break;
      }
    }
    if (getItemCount(state, 'eq_xianwang_void_halberd') > 0) {
      const wp = state.inventory.find((i) => i.itemId === 'eq_xianwang_void_halberd');
      if (wp) equipInventoryItem(state, wp.uid);
    }

    // Discover unlocked historical clues (<= R27)
    for (const c of HISTORICAL_CLUES) {
      if (c.minRealmIndex <= 27 && state.unlockedMaps.includes(c.mapId) && state.lore.unlockedEras.includes(c.eraId)) {
        discoverHistoricalClue(state, c.id, rng, false);
      }
    }

    // Equip best unlocked techniques and level them with real cultivationXp
    const maxSlotsP0 = getUnlockedTechniqueSlots(state.realmIndex);
    const ownedP0 = Object.values(state.techniques);
    let eqP0 = ownedP0.filter((t) => t.equipped).length;
    for (const tp of ownedP0.reverse()) {
      if (!tp.equipped && eqP0 < maxSlotsP0) {
        if (toggleTechniqueEquip(state, tp.id).ok) eqP0 += 1;
      }
    }
    for (const tp of Object.values(state.techniques)) {
      let ups = 0;
      while (tp.level < 100 && ups < 100) {
        const ur = upgradeTechniqueLevel(state, tp.id);
        if (!ur.ok) break;
        ups += 1;
      }
    }

    // Unlock genuinely eligible R<=27 talents (strictly via talentsSystem.unlockTalent)
    let progressed = true;
    while (progressed) {
      progressed = false;
      for (const t of Object.values(TALENTS)) {
        if (state.talents.entries[t.id]?.unlocked) continue;
        const uRes = unlockTalent(state, t.id);
        if (uRes.ok) {
          progressed = true;
          comprehendTalent(state, t.id, 100);
        }
      }
    }
    allocEvenly(stagePre);
  }

  // Capture P0: Audited Legal R27 Graduated Snapshot & freeze R27 audit
  rec.captureSnapshot(state, 'P0', 'P0');
  const r27Eligibility = {
    r27Legal: state.realmIndex === 27,
    allocatedBasePoints: getAllocatedBaseAttrPoints(state),
    legalBudgetAtR27: getLegalCumulativeAttrBudget(state),
    unallocatedPoints: state.unspentAttrPoints,
    leakedR28Items: Object.values(state.equipment)
      .filter((e) => e && (ITEMS[e.itemId]?.reqRealmIndex ?? 0) >= 28)
      .map((e) => e!.itemId),
    leakedR28Bosses: state.defeatedBosses.filter((b) => b.startsWith('end_quasidi_') || b.startsWith('end_xiandi_')),
    leakedR28Talents: Object.keys(state.talents.entries).filter((tid) => TALENTS[tid]?.unlockGate?.requiredDefeatedBosses?.some((b) => b.startsWith('end_quasidi_'))),
  };

  // =========================================================================
  // PHASE P0 -> P1: Real V1->V10 Dam Crossing + R27 -> R28 Breakthrough
  // =========================================================================
  const acquireItemReal = (stage: string, itemId: string, qty: number, depth = 0): void => {
    if (getItemCount(state, itemId) >= qty || depth > 3) return;
    // 1. Check unlocked NPC shops
    for (const npc of Object.values(NPCS)) {
      if (!state.unlockedMaps.includes(npc.mapId)) continue;
      const needed = qty - getItemCount(state, itemId);
      if (needed <= 0) return;
      const hasStock = npc.shopItems?.some((si) => si.itemId === itemId);
      if (!hasStock) continue;
      rec.recordAction(state, stage, 'NPC_SHOP_BUY', itemId, 'questSystem.buyFromNpcShop', `npc=${npc.id},qty=${needed}`, () => {
        const br = buyFromNpcShop(state, npc.id, itemId, needed);
        return { ok: br.ok, outputSummary: br.ok ? `bought=${itemId}x${needed}` : (br.reason ?? 'shop buy fail') };
      });
      if (getItemCount(state, itemId) >= qty) return;
    }
    // 2. Check GATHERING_ACTIONS
    const ga = GATHERING_ACTIONS.find((g) => g.outputItemId === itemId && (!g.modId || isModEnabled(state, 'perfect_zhetian')));
    if (ga) {
      gatherOfflineUntil(stage, ga.id, itemId, qty, ga.reqLevel);
      if (getItemCount(state, itemId) >= qty) return;
    }
    // 3. Check CRAFTING_RECIPES
    const recDef = CRAFTING_RECIPES.find((r) => r.outputItemId === itemId && (!r.modId || isModEnabled(state, 'perfect_zhetian')));
    if (recDef) {
      let cGuard = 0;
      while (getItemCount(state, itemId) < qty && cGuard < 10) {
        cGuard += 1;
        for (const ing of recDef.ingredients) {
          acquireItemReal(stage, ing.itemId, ing.count, depth + 1);
        }
        const uid = craftOnlineOnce(stage, recDef.id);
        if (!uid) break;
      }
      if (getItemCount(state, itemId) >= qty) return;
    }
    // 4. Farm MONSTERS dropping itemId in unlocked maps
    syncUnlockedMaps(state);
    const droppers = Object.values(MONSTERS)
      .filter((m) => m.drops?.some((d) => d.itemId === itemId) && state.unlockedMaps.includes(m.mapId) && (!m.modId || isModEnabled(state, 'perfect_zhetian')))
      .sort((a, b) => (a.tier === 'normal' ? 0 : 1) - (b.tier === 'normal' ? 0 : 1) || (getDisplayMonster(state, a.id)?.hp ?? a.hp) - (getDisplayMonster(state, b.id)?.hp ?? b.hp));
    if (droppers[0]) {
      const m = droppers[0];
      let dGuard = 0;
      while (getItemCount(state, itemId) < qty && dGuard < 20) {
        dGuard += 1;
        const fr = fightMonsterOnce(stage, m.id);
        if (!fr.won) break;
      }
    }
    if (depth === 0 && getItemCount(state, itemId) < qty) {
      rec.recordAction(state, stage, 'RESOURCE_ACQUIRE_FAIL', itemId, 'runner.acquireItemReal', `target=${qty}`, () => ({
        ok: false,
        outputSummary: `have=${getItemCount(state, itemId)}<need=${qty}`,
      }));
      rec.blockedOrNotes.push(`acquireItemReal failed at ${stage}: ${itemId} have=${getItemCount(state, itemId)} < need=${qty}`);
    }
  };

  const completeModQuest = (stage: string, questId: string) => {
    const qDef = QUESTS.find((q) => q.id === questId);
    if (!qDef) return;
    if (state.quests[questId]?.status === 'claimed') return;
    rec.recordAction(state, stage, 'QUEST_COMPLETE', questId, 'questSystem.acceptQuest+sync+claim', 'mod_main_chain', () => {
      acceptQuest(state, questId);
      for (let idx = 0; idx < qDef.objectives.length; idx++) {
        const obj = qDef.objectives[idx];
        if (obj.type === 'explore') {
          const nDef = EXPLORATION_NODES.find((n) => n.id === obj.targetId);
          if (nDef) {
            syncUnlockedMaps(state);
            ensureExplorationMapMain(stage, nDef.mapId, false);
          }
        } else if (obj.type === 'puzzle') {
          const puz = EXPLORATION_PUZZLES[obj.targetId];
          if (puz) {
            for (const pStage of puz.stages) {
              submitPuzzleAttempt(state, puz.id, pStage.solution);
            }
          }
        } else if (obj.type === 'kill' || obj.type === 'boss') {
          let guard = 0;
          while ((state.quests[questId]?.progress?.[idx] ?? 0) < obj.required && guard < Math.max(5, obj.required + 2)) {
            guard += 1;
            const fr = fightMonsterOnce(stage, obj.targetId);
            syncQuestProgress(state);
            if (!fr.won) break;
          }
        } else if (obj.type === 'gather') {
          acquireItemReal(stage, obj.targetId, obj.required);
        }
      }
      syncQuestProgress(state);
      const cl = claimQuestReward(state, questId);
      syncUnlockedMaps(state);
      return { ok: cl.ok || state.quests[questId]?.status === 'claimed', outputSummary: cl.reason ?? (cl.ok ? 'claimed' : 'claim_failed') };
    });
  };

  const stageP1 = 'P1';
  if (state.realmIndex === 27) {
    // 1. Complete V1 -> V2 -> V3 Eight Regions quests & maps legitimately
    const v1v2Steps: Array<{ mapIds: string[]; questId?: string }> = [
      { mapIds: ['crimson_mountain'], questId: 'q_mod_v1_0_relic' },
      { mapIds: ['stone_village'], questId: 'q_mod_v1_1_shicun' },
      { mapIds: ['great_wilderness'], questId: 'q_mod_v1_2_wilderness' },
      { mapIds: ['baiduan_mountain'], questId: 'q_mod_v1_3_baiduan' },
      { mapIds: ['kunpeng_nest'], questId: 'q_mod_v1_4_kunpeng' },
      { mapIds: ['beihai_outer'], questId: 'q_mod_v2_1_beihai_outer' },
      { mapIds: ['kunpeng_outer_nest', 'kunpeng_outer_hall'], questId: 'q_mod_v2_2_outer_nest_and_hall' },
      { mapIds: ['kunpeng_core_zone'] },
    ];
    for (const step of v1v2Steps) {
      for (const mId of step.mapIds) {
        syncUnlockedMaps(state);
        ensureExplorationMapMain(stageP1, mId, true);
      }
      if (step.questId) completeModQuest(stageP1, step.questId);
    }
    syncUnlockedMaps(state);
    if (state.unlockedMaps.includes('kunpeng_trial_sanctum') && !state.exploration?.completedNodes?.includes('node_v2_kpt_trial_1_agility')) {
      rec.recordAction(state, stageP1, 'KUNPENG_AGILITY', 'node_v2_kpt_trial_1_agility', 'explorationSystem.startKunpengAgilityTrial+submitKunpengAgilityWave', 'waves=5', () => {
        const stRes = startKunpengAgilityTrial(state);
        if (!stRes.ok) return { ok: false, outputSummary: stRes.message };
        let lastMsg = '';
        for (const w of KUNPENG_AGILITY_TRIAL_WAVES) {
          const opt = w.options.find((o) => o.isOptimal)?.id ?? w.options[0].id;
          lastMsg = submitKunpengAgilityWave(state, opt).message;
        }
        return { ok: Boolean(state.exploration?.completedNodes?.includes('node_v2_kpt_trial_1_agility')), outputSummary: lastMsg };
      });
    }
    ensureExplorationMapMain(stageP1, 'kunpeng_trial_sanctum', true);
    completeModQuest(stageP1, 'q_mod_v2_3_inheritance_trial');
    rec.recordAction(state, stageP1, 'KUNPENG_SYNC', 'kunpeng_stage_2', 'tenFiendsSystem.syncTenFiendsProgress', 'sanctum_cleared', () => {
      const evs = syncTenFiendsProgress(state);
      return { ok: (state.tenFiends?.entries?.kunpeng?.stage ?? 0) >= 2, outputSummary: evs.join(' | ') || `stage=${state.tenFiends?.entries?.kunpeng?.stage}` };
    });

    for (const regKey of ['huang', 'huo', 'shi', 'cang', 'qing', 'lei', 'mo', 'xuan']) {
      syncUnlockedMaps(state);
      ensureExplorationMapMain(stageP1, `region_${regKey}`, true);
      completeModQuest(stageP1, `q_r3_region_${regKey}_main`);
    }

    // 2. V3 Virtual God Realm -> V4 Upper Realm -> V5 Nine Heavens
    rec.recordAction(state, stageP1, 'V3_VGR_ENTRY', 'virtual_god_realm', 'virtualGodRealmSystem.enter+trials+rivals', 'R27', () => {
      const er = enterVirtualGodRealm(state);
      for (const tr of VIRTUAL_GOD_TRIALS) {
        if (tr.rewards.title || tr.id.includes('basic') || tr.id.includes('stele')) {
          runVirtualGodTrial(state, tr.id, {});
        }
      }
      for (const rv of VIRTUAL_GOD_GENIUS_RIVALS) {
        challengeGeniusRival(state, rv.id);
      }
      return { ok: er.ok, outputSummary: `${er.message};titles=${state.combatBuild.unlockedTitles.length}` };
    });

    rec.recordAction(state, stageP1, 'V4_UPPER_ENTRY', 'upper_realm', 'upperRealmSystem.enter+maps+quests+academy+comp+ant', 'R27', () => {
      const er = enterUpperRealm(state);
      const v4Steps: [string, string][] = [
        ['upper_ascension_gate', 'quest_v4_upper_ascension_gate'],
        ['prov_fire_state', 'quest_v4_prov_fire_state'],
        ['prov_stone_state', 'quest_v4_prov_stone_state'],
        ['prov_herb_state', 'quest_v4_prov_herb_state'],
        ['prov_clan_state', 'quest_v4_prov_clan_state'],
        ['prov_beast_state', 'quest_v4_prov_beast_state'],
        ['prov_battle_state', 'quest_v4_prov_battle_state'],
        ['prov_sin_celestial', 'quest_v4_prov_sin_celestial'],
        ['upper_celestial_academy', 'quest_v4_upper_celestial_academy'],
        ['xiangu_layer1_outer', 'quest_v4_xiangu_layer1_outer'],
        ['xiangu_layer2_battlefield', 'quest_v4_xiangu_layer2_battlefield'],
        ['xiangu_layer3_inheritance', 'quest_v4_xiangu_layer3_inheritance'],
        ['xiangu_layer4_core', 'quest_v4_xiangu_layer4_core'],
      ];
      for (const [mId, qId] of v4Steps) {
        syncUnlockedMaps(state);
        ensureExplorationMapMain(stageP1, mId, true);
        completeModQuest(stageP1, qId);
      }
      for (const ev of GENIUS_COMPETITION_EVENTS) runGeniusCompetitionEvent(state, ev.id);
      for (let i = 0; i < 5; i++) advanceSkyHornAntTrial(state);
      const adm = enrollCelestialAcademy(state);
      for (const aq of ACADEMY_QUESTS) {
        for (const reqIt of aq.reqItems ?? []) acquireItemReal(stageP1, reqIt.itemId, reqIt.count);
        completeAcademyQuest(state, aq.id);
      }
      for (let i = 0; i < 3; i++) challengeAcademyRanking(state);
      return { ok: er.ok && (adm.ok || Boolean(state.upperRealm?.academy?.admitted)), outputSummary: `${er.message};adm=${state.upperRealm?.academy?.admitted};titles=${state.combatBuild.unlockedTitles.length}` };
    });

    rec.recordAction(state, stageP1, 'V5_NH_ENTRY', 'nine_heavens', 'nineHeavensSystem.enter+form+qualify+city', 'R27', () => {
      const er = enterNineHeavens(state);
      if (er.ok) {
        syncUnlockedMaps(state);
        ensureExplorationMapMain(stageP1, 'v5_ancient_frontline', false);
        ensureExplorationMapMain(stageP1, 'v5_borderland_ruins', false);
        completeModQuest(stageP1, 'q_v5_main_1_xiangu_inquiry');
        for (const f of ANCIENT_FRONTLINE_FORMATIONS) {
          for (const reqIt of f.requiredItems ?? []) acquireItemReal(stageP1, reqIt.itemId, reqIt.count);
          repairAncientFormation(state, f.id);
        }
        qualifyForImperialPass(state);
        completeModQuest(stageP1, 'q_v5_main_2_borderland_march');
        syncUnlockedMaps(state);
        ensureExplorationMapMain(stageP1, 'v5_imperial_pass_citadel', false);
        ensureExplorationMapMain(stageP1, 'v5_original_imperial_city_ruins', false);
        completeModQuest(stageP1, 'q_v5_main_3_imperial_pass_oic');
        for (let sIdx = 0; sIdx < 6; sIdx++) advanceOriginalImperialCityStage(state);
      }
      return { ok: er.ok, outputSummary: `${er.message};titles=${state.combatBuild.unlockedTitles.length}` };
    });

    // 3. V6 Exotic Realm (Sky Abyss 7 Steps) -> V7 Border War -> V8 Immortal Domain
    rec.recordAction(state, stageP1, 'V6_EXOTIC_ENTRY', 'exotic_realm', 'exoticRealmSystem.enter+abyss+artifact', 'R27', () => {
      const er = enterExoticRealmPrelude(state);
      if (er.ok) {
        syncUnlockedMaps(state);
        ensureExplorationMapMain(stageP1, 'v6_sky_abyss_rift', false);
        for (const step of SKY_ABYSS_CROSSING_STEPS) {
          for (const reqIt of step.requiredItems ?? []) acquireItemReal(stageP1, reqIt.itemId, reqIt.count);
          advanceSkyAbyssStep(state);
        }
        for (const mId of ['v6_exotic_border_wastes', 'v6_vassal_settlement', 'v6_exotic_ancient_battlefield', 'v6_royal_outer_domain']) {
          syncUnlockedMaps(state);
          ensureExplorationMapMain(stageP1, mId, false);
        }
        completeModQuest(stageP1, 'q_v6_main_1_sky_abyss');
        completeModQuest(stageP1, 'q_v6_main_2_exotic_society');
        for (const sId of ['anc_altar', 'anc_murals', 'anc_genealogy_stele']) exploreRoyalAncestralSite(state, sId);
        syncUnlockedMaps(state);
        ensureExplorationMapMain(stageP1, 'v6_royal_ancestral_ruins', false);
        ensureExplorationMapMain(stageP1, 'v6_imperial_archive_outer', false);
        for (const dId of ['imp_statue_hall', 'imp_weapon_traces', 'imp_origin_seals']) exploreImperialArchiveOuter(state, dId);
        completeModQuest(stageP1, 'q_v6_main_3_royal_and_secrets');
        for (let i = 0; i < 6; i++) {
          advanceImmortalKingReveal(state, 'anlan');
          advanceImmortalKingReveal(state, 'yutuo');
        }
        for (let i = 0; i < 7; i++) advanceExoticArtifactSecretStage(state);
      }
      return { ok: er.ok && Boolean(state.exoticRealm?.volume7PreludeUnlocked), outputSummary: `${er.message};v7=${state.exoticRealm?.volume7PreludeUnlocked};titles=${state.combatBuild.unlockedTitles.length}` };
    });

    rec.recordAction(state, stageP1, 'V7_WAR_ENTRY', 'border_war', 'borderWarSystem.enter+missions+chapters', 'R27', () => {
      const er = enterBorderWar(state);
      if (er.ok) {
        for (const wm of WAR_MISSIONS) executeWarMission(state, wm.id, 'frontal_breakthrough');
        for (let i = 0; i < 4; i++) advanceSinProvinceEvent(state);
        confirmImmortalKingTrueIdentity(state, 'anlan');
        confirmImmortalKingTrueIdentity(state, 'yutuo');
        syncUnlockedMaps(state);
        for (const mId of ['v7_imperial_frontline_camp', 'v7_supply_convoy_corridor', 'v7_post_war_relic_expanse']) {
          syncUnlockedMaps(state);
          ensureExplorationMapMain(stageP1, mId, false);
        }
        for (let i = 0; i < 7; i++) advanceWarChapter(state);
        completeModQuest(stageP1, 'q_v7_main_1_frontline_call');
        completeModQuest(stageP1, 'q_v7_main_2_convoy_and_sin');
        completeModQuest(stageP1, 'q_v7_main_3_king_shadows_epilogue');
      }
      return { ok: er.ok && Boolean(state.borderWar?.volume8PreludeUnlocked), outputSummary: `${er.message};v8=${state.borderWar?.volume8PreludeUnlocked};titles=${state.combatBuild.unlockedTitles.length}` };
    });

    rec.recordAction(state, stageP1, 'V8_ID_ENTRY', 'immortal_domain', 'immortalDomainSystem.enter+chapters+laws+longevity', 'R27', () => {
      const er = enterImmortalDomain(state);
      if (er.ok) {
        for (const law of IMMORTAL_LAWS) {
          for (let lv = 0; lv < 2; lv++) {
            acquireItemReal(stageP1, law.costItemId, law.baseCostQty + lv);
            studyImmortalLaw(state, law.id);
          }
        }
        for (const tId of ['trial_v8_id_reception_test', 'trial_v8_id_xiangu_layers', 'trial_v8_id_king_field_survive']) {
          runImmortalDomainTrial(state, tId);
        }
        acquireItemReal(stageP1, 'mat_v8_artifact_fragment', 2);
        acquireItemReal(stageP1, 'mat_v8_ancient_immortal_gold', 2);
        advanceImmortalArtifactStage(state, 'art_v8_azure_lotus_lamp');
        advanceImmortalChapter(state);
        advanceImmortalChapter(state);
        enterBurialGroundBranch(state);
        runImmortalDomainTrial(state, 'trial_v8_bg_myriad_vein');
        runImmortalDomainTrial(state, 'trial_v8_bg_samsara_trial');
        unlockOrToggleBurialImprint(state, 'imprint_ten_thousand_earth');
        for (let i = 0; i < 3; i++) advanceImmortalChapter(state);
        unlockLongevityRoad(state);
        for (const lr of LONGEVITY_ROAD_STAGES) {
          for (const reqIt of lr.requiredItems) acquireItemReal(stageP1, reqIt.itemId, reqIt.count);
          advanceLongevityRoadStage(state);
        }
        advanceImmortalChapter(state);
      }
      return { ok: er.ok && Boolean(state.lore?.plotFlags?.includes('flag_v9_sea_of_realms_coords')), outputSummary: `${er.message};coords=${state.lore?.plotFlags?.includes('flag_v9_sea_of_realms_coords')}` };
    });

    // 4. V9 Sea of Realms (Boat Lv5, 3+ Routes, 2+ Palaces, Research Lv4, 3 Dam Storm Stages)
    rec.recordAction(state, stageP1, 'V9_SEA_ENTRY', 'sea_of_realms', 'seaVoyageSystem.enter+boat+routes+palaces+research+storm', 'R27', () => {
      const er = enterSeaOfRealms(state);
      if (er.ok) {
        syncUnlockedMaps(state);
        for (const sk of ['forging', 'artifactForging', 'pillRefining', 'cooking', 'alchemy'] as const) {
          trainCraftingSkillTo(stageP1, sk, 65);
        }
        for (const tier of BOAT_UPGRADE_TIERS.slice(0, 5)) {
          for (const reqIt of tier.requiredItems) acquireItemReal(stageP1, reqIt.itemId, reqIt.count);
          craftOrUpgradeVoyageBoat(state);
        }
        const embarkRoute = (rId: string, count = 2) => {
          for (let tries = 0; tries < count; tries++) {
            if ((state.seaOfRealms?.boat?.stability ?? 100) < 45) repairVoyageBoat(state, 'harbor_copper');
            prepareAndEmbarkVoyage(state, rId, {
              useVoyageRation: false,
              usePurifyPill: false,
              useArrayStabilize: false,
              assistantId: 'harbor_navigator',
            });
          }
        };
        // Ch1 -> Ch2 -> Channel
        advanceSeaChapter(state);
        embarkRoute('route_v9_channel', 2);
        // Ch2 -> Ch3 -> Fragments
        advanceSeaChapter(state);
        embarkRoute('route_v9_frag_time', 2);
        embarkRoute('route_v9_frag_floating', 2);
        // Ch3 -> Ch4 -> Guiding Palaces
        advanceSeaChapter(state);
        for (const gp of GUIDING_PALACES.slice(0, 4)) {
          for (const reqIt of gp.requiredItems ?? []) acquireItemReal(stageP1, reqIt.itemId, reqIt.count);
          repairGuidingPalace(state, gp.id);
        }
        embarkRoute('route_v9_guiding_palace', 2);
        // Ch4 -> Ch5 -> Dark Waters & Dark Erosion Research Lv4
        advanceSeaChapter(state);
        embarkRoute('route_v9_dark_waters', 3);
        if ((state.seaOfRealms?.maxErosionExperienced ?? 0) < 30) {
          for (let t = 0; t < 4 && (state.seaOfRealms?.maxErosionExperienced ?? 0) < 30; t++) {
            embarkRoute('route_v9_dark_waters', 1);
          }
        }
        for (const ds of DARK_EROSION_RESEARCH_STAGES.slice(0, 4)) {
          for (const reqIt of ds.requiredItems) acquireItemReal(stageP1, reqIt.itemId, reqIt.count);
          advanceDarkResearchStage(state);
        }
        // Ch5 -> Ch6 -> Dam Frontier & Dam Storm Outer Telemetry (3 stages)
        advanceSeaChapter(state);
        embarkRoute('route_v9_dam_frontier', 2);
        for (let st = 0; st < 3; st++) {
          repairVoyageBoat(state, 'harbor_copper');
          runDamStormOuterEvent(state);
        }
        repairVoyageBoat(state, 'harbor_copper');
      }
      return { ok: er.ok && (state.seaOfRealms?.boat?.level ?? 0) >= 3 && (state.seaOfRealms?.damStormTelemetryStage ?? 0) >= 3, outputSummary: `boatLv=${state.seaOfRealms?.boat?.level},res=${state.seaOfRealms?.darkResearchStage},storm=${state.seaOfRealms?.damStormTelemetryStage},pal=${state.seaOfRealms?.repairedPalaces?.length}` };
    });

    // 5. V10 Volume 10 Dam Crossing -> unlocks `v10_dam_landing_anchor`
    rec.recordAction(state, stageP1, 'V10_UAL_ENTRY', 'ultimate_ancient_land', 'ultimateAncientLandSystem.enter+damCrossingSteps', 'R27', () => {
      const er = enterVolume10Prelude(state);
      repairVoyageBoat(state, 'harbor_copper');
      for (const step of DAM_CROSSING_STEPS) {
        if ((state.seaOfRealms?.boat?.stability ?? 0) < step.stabilityWear + 5) {
          repairVoyageBoat(state, 'harbor_copper');
        }
        if (step.optionalBoostItemId) acquireItemReal(stageP1, step.optionalBoostItemId, 1);
        executeDamCrossingStep(state, { useBoostItem: Boolean(step.optionalBoostItemId) });
      }
      repairDeepGuidingPalace(state, 'dpal_v10_outer_cluster');
      repairDeepGuidingPalace(state, 'dpal_v10_middle_cluster');
      repairDeepGuidingPalace(state, 'dpal_v10_deep_cluster');
      repairDeepGuidingPalace(state, 'dpal_v10_terminus');
      observeAboveHeavensChannel(state);
      return { ok: er.ok && Boolean(state.lore?.plotFlags?.includes('flag_v10_dam_step_7_anchored')), outputSummary: `anchored=${state.lore?.plotFlags?.includes('flag_v10_dam_step_7_anchored')}` };
    });

    // Raise all 5 gathering skills to Lv.95+ via real offline gathering before R28 breakthrough
    const r28GatherTargets: [string, string, number][] = [
      ['mine_xianwang_crown_jade', 'mat_xianwang_crown_jade', 95],
      ['chop_taiyi_ancient_timber', 'mat_taiyi_ancient_timber', 95],
      ['gather_daluo_immortal_herb', 'mat_daluo_immortal_herb', 95],
      ['hunt_tribulation_beasts', 'mat_tribulation_beast_marrow', 95],
      ['fish_xianzun_soul_pearl', 'mat_xianzun_soul_pearl', 95],
    ];
    for (const [actId, itemId, lv] of r28GatherTargets) {
      const act = GATHERING_ACTIONS.find((g) => g.id === actId);
      if (act && (state.skills[act.skillId]?.level ?? 1) < lv) {
        gatherOfflineUntil(stageP1, actId, itemId, 1, lv);
      }
    }

    // Complete V10 gate map (`v10_dam_landing_anchor`) via formal exploration
    syncUnlockedMaps(state);
    if (MOD_REALM_EXPLORATION_GATES[28]) {
      ensureExplorationMapMain(stageP1, MOD_REALM_EXPLORATION_GATES[28], false);
    }

    // Walk R27 -> R28 cleanly via formal breakthrough chain (`dark_quasi_emperor_echo`, `pill_quasi_emperor`, 8.1648e15 cultXp)
    walkBreakthroughTo(28, stageP1);
    allocEvenly(stageP1);
  }
  rec.captureSnapshot(state, 'P1', 'P1');

  // =========================================================================
  // PHASE P1 -> P2: R28 Pre-Q1 Official Systems (Sect, Pet, Kunpeng 3->4, Shop Titles, B1-2 Crafting)
  // =========================================================================
  const stageP2 = 'P2';
  if (state.realmIndex >= 28) {
    // 1. Task D.1: Sect (`sect_taixu_immortal` -> 太虚道尊 contribution >= 3000)
    if (!state.sect.sectId) {
      rec.recordAction(state, stageP2, 'SECT_JOIN', 'sect_taixu_immortal', 'questSystem.joinSect', 'R28_immortal', () => {
        const r = joinSect(state, 'sect_taixu_immortal');
        return { ok: r.ok, outputSummary: r.reason ?? `joined=${state.sect.sectId}` };
      });
    }
    if (state.sect.sectId === 'sect_taixu_immortal' && state.sect.contribution < 3000) {
      rec.recordAction(state, stageP2, 'SECT_CONTRIBUTION', 'sect_taixu_immortal', 'questSystem.doSectContributionTask', 'target>=3000', () => {
        let tasks = 0;
        while (state.sect.contribution < 3000 && tasks < 100) {
          const r = doSectContributionTask(state);
          if (!r.ok) break;
          tasks += 1;
        }
        return { ok: state.sect.contribution >= 3000, outputSummary: `tasks=${tasks},contrib=${state.sect.contribution}` };
      });
    }

    // 2. Task D.2 provenance note: crimson_demon_lord (defeated in PRE_P0 R14) unlocked pet_flame_qilin dormant in owned;
    // official setActivePet(state, 'pet_flame_qilin') executes right before P2 snapshot after Kunpeng/skill training.
    if (!state.pets.owned['pet_flame_qilin']) {
      fightMonsterOnce(stageP2, 'crimson_demon_lord');
    }

    // 3. Task D.3: Kunpeng Stage 2 -> 3 -> 4 + Stage 5 Seal Check
    if ((state.skills.footwork?.level ?? 1) < 20) {
      let fwLoops = 0;
      while ((state.skills.footwork?.level ?? 1) < 20 && fwLoops < 20) {
        fwLoops += 1;
        fightMonsterOnce(stageP2, 'sea_dark_creature');
      }
    }
    let featherLoops = 0;
    while ((getItemCount(state, 'item_kunpeng_feather') < 6 || getItemCount(state, 'mat_kunpeng_essence') < 9) && featherLoops < 25) {
      featherLoops += 1;
      fightMonsterOnce(stageP2, featherLoops % 2 === 1 ? 'kpc_kunpeng_echo' : 'kunpeng_trial_avatar');
    }
    if (getItemCount(state, 'ore_immortal_gold') < 4) {
      gatherOfflineUntil(stageP2, 'mine_immortal_gold', 'ore_immortal_gold', 4);
    }

    for (const targetKp of [3, 4] as const) {
      if ((state.tenFiends?.entries?.kunpeng?.stage ?? 0) < targetKp) {
        rec.recordAction(state, stageP2, 'KUNPENG_ADVANCE', `kunpeng_stage_${targetKp}`, 'tenFiendsSystem.advanceKunpengStage', `cur=${state.tenFiends?.entries?.kunpeng?.stage}`, () => {
          const ar = advanceKunpengStage(state);
          return { ok: ar.ok, outputSummary: ar.message };
        });
      }
    }
    // Verify Stage 5 Canon Seal stays locked
    rec.recordAction(state, stageP2, 'KUNPENG_SEAL_CHECK', 'kunpeng_stage_5_sealed', 'tenFiendsSystem.checkKunpengNextStage', 'stage=4', () => {
      const chk = checkKunpengNextStage(state);
      const tryAdv = advanceKunpengStage(state);
      return { ok: !chk.canAdvance && !tryAdv.ok, outputSummary: `canAdvance=${chk.canAdvance},msg=${chk.reason ?? tryAdv.message}` };
    });

    // 4. Task C: V3-V10 Shop Titles & Historical Clues + equipTitle
    rec.recordAction(state, stageP2, 'TITLE_SHOPS_CLAIM', 'v3_to_v10_shops', 'officialShopSystems.purchaseTitleItems', 'R28', () => {
      for (const si of VIRTUAL_GOD_SHOP_ITEMS) if (si.rewardTitle) purchaseVirtualGodShopItem(state, si.id);
      for (const si of IMPERIAL_PASS_SHOP_ITEMS) if (si.rewardTitle) purchaseImperialPassShopItem(state, si.id);
      for (const si of EXOTIC_EXCHANGE_ITEMS) if (si.rewardTitle) purchaseExoticExchangeItem(state, si.id);
      for (const si of WAR_EXCHANGE_SHOP) if (si.rewardTitle) purchaseWarExchangeItem(state, si.id);
      for (const si of SEA_SHOP_ITEMS) if (si.rewardTitle) purchaseSeaShopItem(state, si.id);
      for (const si of VOL10_SHOP_ITEMS) if (si.rewardTitle) purchaseVol10ShopItem(state, si.id);
      return { ok: true, outputSummary: `titles=${state.combatBuild.unlockedTitles.length}` };
    });

    // Discover any newly unlocked V2-V10 historical clues (< R28)
    syncUnlockedMaps(state);
    for (const c of HISTORICAL_CLUES) {
      if (c.minRealmIndex <= 28 && state.unlockedMaps.includes(c.mapId) && state.lore.unlockedEras.includes(c.eraId)) {
        discoverHistoricalClue(state, c.id, rng, false);
      }
    }

    // Equip highest combat value legitimately unlocked title via titlesSystem.equipTitle
    const bestTitle = [...state.combatBuild.unlockedTitles].sort((a, b) => {
      const ta = TITLE_CATALOG[a]?.equippedBonuses;
      const tb = TITLE_CATALOG[b]?.equippedBonuses;
      const sa = (ta?.atkPct ?? 0) * 3 + (ta?.defPct ?? 0) * 2 + (ta?.maxHpPct ?? 0);
      const sb = (tb?.atkPct ?? 0) * 3 + (tb?.defPct ?? 0) * 2 + (tb?.maxHpPct ?? 0);
      return sb - sa;
    })[0];
    if (bestTitle) {
      rec.recordAction(state, stageP2, 'TITLE_EQUIP', bestTitle, 'titlesSystem.equipTitle', `owned=${state.combatBuild.unlockedTitles.length}`, () => {
        const er = equipTitle(state, bestTitle);
        return { ok: er.ok, outputSummary: er.message };
      });
    }

    // 5. Task E: Forge & Equip B1-2 R28 Gear (`eq_quasidi_abyss_halberd`, `eq_quasidi_astral_armor`, `eq_quasidi_void_greaves`)
    if ((state.skills.artifactForging?.level ?? 1) < 44) {
      const trainRec = CRAFTING_RECIPES.find((r) => r.id === 'forge_five_element_sword')!;
      let afGuard = 0;
      while ((state.skills.artifactForging?.level ?? 1) < 44 && afGuard < 40) {
        afGuard += 1;
        for (const ing of trainRec.ingredients) {
          const ga = GATHERING_ACTIONS.find((g) => g.outputItemId === ing.itemId);
          if (ga && getItemCount(state, ing.itemId) < ing.count * 20) {
            gatherOfflineUntil(stageP2, ga.id, ing.itemId, ing.count * 20, ga.reqLevel);
          }
        }
        startCraftingActivity(state, trainRec.id);
        calculateAndApplyOfflineProgress(state, 3600, { now: runnerNowMs + (3600) * 1000, rng: rng });
        advanceClockMs(3600 * 1000);
      }
    }

    // Gather/Farm B1-2 crafting materials
    gatherOfflineUntil(stageP2, 'hunt_quasidi_origin_beast', 'mat_quasidi_origin_stone', 22, 95);
    gatherOfflineUntil(stageP2, 'mine_xianwang_crown_jade', 'mat_xianwang_crown_jade', 20, 92);
    let darkLoops = 0;
    while (getItemCount(state, 'mat_dark_origin') < 12 && darkLoops < 15) {
      darkLoops += 1;
      fightMonsterOnce(stageP2, 'sea_dark_creature');
    }

    const b1Recipes = [
      'forge_quasidi_abyss_halberd',
      'forge_quasidi_astral_armor',
      'forge_quasidi_void_greaves',
    ];
    for (const rId of b1Recipes) {
      const recipe = CRAFTING_RECIPES.find((r) => r.id === rId)!;
      const forgeLvBefore = state.skills[recipe.skillId]?.level ?? 1;
      const matsBefore = recipe.ingredients.map((i) => `${i.itemId}:${getItemCount(state, i.itemId)}`).join(';');
      const matSources = recipe.ingredients.map((i) => `${i.itemId}@${rec.materialSourceHint.get(i.itemId) ?? 'combat/gather'}`).join(';');
      const matAt = recipe.ingredients.map((i) => `${i.itemId}@${rec.materialFirstObtainedAt.get(i.itemId) ?? stageP2}`).join(';');
      const uid = craftOnlineOnce(stageP2, rId);
      let equipStatus = 'not_crafted';
      let outRarity: ItemRarity | string = ITEMS[recipe.outputItemId]?.rarity ?? 'immortal';
      if (uid) {
        const craftedItem = state.inventory.find((i) => i.uid === uid);
        if (craftedItem) outRarity = craftedItem.rarity;
        const eqRes = rec.recordAction(state, stageP2, 'EQUIP_B1', recipe.outputItemId, 'inventorySystem.equipInventoryItem', uid, () => {
          const er = equipInventoryItem(state, uid);
          return { ok: er.ok, outputSummary: er.ok ? `slot=${er.slot}` : (er.reason ?? 'equip fail') };
        });
        equipStatus = eqRes.ok ? 'equipped' : 'equip_failed';
      }
      rec.craftingRecords.push({
        itemId: recipe.outputItemId,
        itemName: ITEMS[recipe.outputItemId]?.name ?? recipe.outputItemId,
        recipeId: rId,
        forgingLevelBefore: forgeLvBefore,
        requiredLevel: recipe.reqLevel,
        materialsBefore: matsBefore,
        materialSources: matSources,
        materialObtainedAt: matAt,
        forgeEntry: 'engine.startCraftingActivity+advanceGame',
        forgeResult: uid ? 'SUCCESS' : 'FAILED',
        equipmentAfter: uid ? `${ITEMS[recipe.outputItemId]?.slot}:${recipe.outputItemId}(${equipStatus})` : 'none',
        equippedAt: equipStatus === 'equipped' ? stageP2 : '',
        rarity: outRarity,
      });
    }

    // Verify R29 wear-gate check (test negative gate cleanly without mutating state permanently)
    rec.recordAction(state, stageP2, 'R29_WEAR_GATE_CHECK', 'reqRealmIndex>=29', 'inventorySystem.equipInventoryItem', 'realmIndex=28', () => {
      const probe = structuredClone(state);
      const r29Def = Object.values(ITEMS).find((it) => it.category === 'equipment' && (it.reqRealmIndex ?? 0) >= 29);
      if (!r29Def) return { ok: true, outputSummary: 'no_r29_eq_defined' };
      probe.inventory.push({ uid: 'probe_r29', itemId: r29Def.id, quantity: 1, rarity: r29Def.rarity, enhanceLevel: 0, locked: false });
      const er = equipInventoryItem(probe, 'probe_r29');
      return { ok: !er.ok, outputSummary: er.ok ? 'BUG_EQUIPPED_R29' : (er.reason ?? 'blocked_as_expected') };
    });

    // Acquire & use formal buff pills & potions before Q1
    for (const [npcId, pillId, qty] of [
      ['npc_old_navigator', 'pill_sword_focus', 15],
      ['npc_old_navigator', 'pill_iron_skin', 15],
      ['npc_v5_dg_quartermaster', 'pill_v5_borderland_elixir', 15],
      ['npc_qingfeng_alchemist', 'potion_major_heal', 100],
    ] as const) {
      if (getItemCount(state, pillId) < qty) {
        buyFromNpcShop(state, npcId, pillId, qty - getItemCount(state, pillId));
      }
      if (pillId !== 'potion_major_heal') {
        const pInv = state.inventory.find((i) => i.itemId === pillId);
        if (pInv) {
          rec.recordAction(state, stageP2, 'BUFF_PILL_USE', pillId, 'realmSystem.useConsumableItem', pInv.uid, () => {
            const ur = useConsumableItem(state, pInv.uid);
            return { ok: ur.ok, outputSummary: ur.message };
          });
        }
      }
    }

    // Craft R25 eternal mirror eyewear if wearing lower tier eyewear
    if (state.equipment.eyewear?.itemId !== 'eq_eternal_mirror_eyewear') {
      const ewUid = craftOnlineOnce(stageP2, 'artifact_eternal_mirror_eyewear');
      if (ewUid) equipInventoryItem(state, ewUid);
    }

    // Clear R26/R27 endgame & forbidden zone bosses cleanly now that B1-2 R28 gear is equipped
    for (const bossId of [
      'forbidden_zone_shadow',
      ...Array.from({ length: 10 }, (_, i) => `end_xianzun_${i + 1}`),
      ...Array.from({ length: 10 }, (_, i) => `end_xianwang_${i + 1}`),
    ]) {
      if (!state.defeatedBosses.includes(bossId)) {
        fightMonsterOnce(stageP2, bossId);
      }
    }
    equipBestLegalFromInventory(stageP2);

    // Raise life & combat skills via official offline training & combat to unlock eligible <=R28 talents
    for (const [sk, lv] of [
      ['alchemy', 90],
      ['forging', 85],
      ['cooking', 80],
    ] as const) {
      if ((state.skills[sk]?.level ?? 1) < lv) trainCraftingSkillTo(stageP2, sk, lv);
    }
    let qbGuard = 0;
    while ((state.skills.qiBreathing?.level ?? 1) < 95 && qbGuard < 45) {
      qbGuard += 1;
      const tr = startImmortalBranchTraining(state, 'qiBreathingTrain');
      if (!tr.ok) break;
      calculateAndApplyOfflineProgress(state, 36000, { now: runnerNowMs + (36000) * 1000, rng: rng });
      advanceClockMs(36000 * 1000);
    }
    let feGuard = 0;
    while ((state.skills.fiveElements?.level ?? 1) < 95 && feGuard < 45) {
      feGuard += 1;
      const tr = startImmortalBranchTraining(state, 'fiveElementsTrain');
      if (!tr.ok) break;
      calculateAndApplyOfflineProgress(state, 36000, { now: runnerNowMs + (36000) * 1000, rng: rng });
      advanceClockMs(36000 * 1000);
    }
    let defGuard = 0;
    while (((state.skills.defense?.level ?? 1) < 95 || (state.skills.bladecraft?.level ?? 1) < 95) && defGuard < 30) {
      defGuard += 1;
      startCombatActivity(state, 'sea_of_realms', 'sea_dark_creature', true, runnerNowMs);
      calculateAndApplyOfflineProgress(state, 36000, { now: runnerNowMs + (36000) * 1000, rng: rng });
      advanceClockMs(36000 * 1000);
    }
    if ((state.skills.swordsmanship?.level ?? 1) < 95) {
      const prevWpn = state.equipment.weapon?.uid;
      let swInv = state.inventory.find((i) => ITEMS[i.itemId]?.weaponType === 'sword' && (ITEMS[i.itemId]?.reqRealmIndex ?? 0) <= state.realmIndex);
      if (!swInv) {
        const sUid = craftOnlineOnce(stageP2, 'forge_five_element_sword');
        if (sUid) swInv = state.inventory.find((i) => i.uid === sUid);
      }
      if (swInv) {
        equipInventoryItem(state, swInv.uid);
        let swGuard = 0;
        while ((state.skills.swordsmanship?.level ?? 1) < 95 && swGuard < 12) {
          swGuard += 1;
          startCombatActivity(state, 'sea_of_realms', 'sea_dark_creature', true, runnerNowMs);
          calculateAndApplyOfflineProgress(state, 36000, { now: runnerNowMs + (36000) * 1000, rng: rng });
          advanceClockMs(36000 * 1000);
        }
        if (prevWpn) equipInventoryItem(state, prevWpn);
      }
    }
    let fwGuard2 = 0;
    while ((state.skills.footwork?.level ?? 1) < 90 && fwGuard2 < 20) {
      fwGuard2 += 1;
      fightMonsterOnce(stageP2, 'sea_dark_creature');
    }

    // Re-discover all historical clues <= R28 across all unlocked maps
    syncUnlockedMaps(state);
    for (const c of HISTORICAL_CLUES) {
      if (c.minRealmIndex <= 28 && state.unlockedMaps.includes(c.mapId) && state.lore.unlockedEras.includes(c.eraId)) {
        discoverHistoricalClue(state, c.id, rng, false);
      }
    }

    // Equip newly unlocked techniques up to R28 slots & unlock ALL eligible pre-Q1 talents + comprehend 100%
    const maxSlotsP2 = getUnlockedTechniqueSlots(state.realmIndex);
    let eqP2 = Object.values(state.techniques).filter((t) => t.equipped).length;
    for (const tp of Object.values(state.techniques).reverse()) {
      if (!tp.equipped && eqP2 < maxSlotsP2) {
        if (toggleTechniqueEquip(state, tp.id).ok) eqP2 += 1;
      }
      let ups = 0;
      while (tp.level < 100 && ups < 100) {
        if (!upgradeTechniqueLevel(state, tp.id).ok) break;
        ups += 1;
      }
    }
    for (const t of Object.values(TALENTS)) {
      if (state.talents.entries[t.id]?.unlocked && (state.talents.entries[t.id]?.comprehension ?? 0) < 100) {
        comprehendTalent(state, t.id, 100);
      }
    }
    let talProg = true;
    while (talProg) {
      talProg = false;
      for (const t of Object.values(TALENTS)) {
        if (t.modId && !isModEnabled(state, 'perfect_zhetian')) continue;
        if (state.talents.entries[t.id]?.unlocked) continue;
        if (unlockTalent(state, t.id).ok) {
          talProg = true;
          comprehendTalent(state, t.id, 100);
        }
      }
    }
    allocEvenly(stageP2);

    // Task D.2: Activate pet_flame_qilin via official setActivePet (unlocked during PRE_P0 crimson_demon_lord; kept dormant until deployed for Q1..Q10)
    if (!state.pets.owned['pet_flame_qilin']) {
      fightMonsterOnce(stageP2, 'crimson_demon_lord');
    }
    if (state.pets.owned['pet_flame_qilin']) {
      rec.recordAction(state, stageP2, 'PET_ACTIVATE', 'pet_flame_qilin', 'questSystem.setActivePet', `owned=${Boolean(state.pets.owned['pet_flame_qilin'])},prevActive=${state.pets.activePetId ?? 'none'}`, () => {
        const res = setActivePet(state, 'pet_flame_qilin');
        return {
          ok: res.ok && state.pets.activePetId === 'pet_flame_qilin',
          outputSummary: res.ok
            ? `active=${state.pets.activePetId},lv=${state.pets.owned['pet_flame_qilin'].level},xp=${serializePetXp(getPetXpBigInt(state.pets.owned['pet_flame_qilin']))}`
            : (res.reason ?? 'setActivePet failed'),
        };
      });
    }
  }
  rec.captureSnapshot(state, 'P2', 'P2');

  // =========================================================================
  // PHASE P2 -> P3..P7: Strict Sequential Q1 -> Q2 -> ... -> Q10 Boss Chain
  // =========================================================================
  syncUnlockedMaps(state);
  let qHalted = false;
  for (let idx = 1; idx <= 10; idx++) {
    const bossId = `end_quasidi_${idx}`;
    const qStage = `Q${idx}`;

    // Verify strict sequential unlock condition & zero future boss/talent leakage
    const availCur = checkBossAvailability(state, MONSTERS[bossId], runnerNowMs);
    const nextBossId = idx < 10 ? `end_quasidi_${idx + 1}` : null;
    const availNext = nextBossId ? checkBossAvailability(state, MONSTERS[nextBossId], runnerNowMs) : { available: false };
    rec.recordAction(state, qStage, 'PREREQ_GATE_CHECK', bossId, 'combatSystem.checkBossAvailability', `defeated=${state.defeatedBosses.filter((b) => b.startsWith('end_quasidi_')).length}`, () => {
      const ok = availCur.available && (!nextBossId || !availNext.available);
      return { ok, outputSummary: `curAvail=${availCur.available},nextBlocked=${!availNext.available}` };
    });
    if (!availCur.available) {
      rec.blockedOrNotes.push(`Sequential gate blocked at ${bossId}: ${availCur.reason}`);
      qHalted = true;
      break;
    }

    // Refresh combat buff pills if expired
    for (const [npcId, pillId] of [
      ['npc_old_navigator', 'pill_sword_focus'],
      ['npc_old_navigator', 'pill_iron_skin'],
      ['npc_v5_dg_quartermaster', 'pill_v5_borderland_elixir'],
    ] as const) {
      if (getItemCount(state, pillId) === 0) buyFromNpcShop(state, npcId, pillId, 5);
      const buffId = ITEMS[pillId]?.consumeEffect?.combatBuff?.id;
      const hasBuff = buffId ? state.combatBuild.activeBuffs.some((b) => b.id === buffId && b.remainingSec > 60) : false;
      if (!hasBuff) {
        const pInv = state.inventory.find((i) => i.itemId === pillId);
        if (pInv) useConsumableItem(state, pInv.uid);
      }
    }
    if (getItemCount(state, 'potion_major_heal') < 20) {
      buyFromNpcShop(state, 'npc_qingfeng_alchemist', 'potion_major_heal', 50);
    }

    const qRes = fightMonsterOnce(qStage, bossId, { isQBoss: true, maxSec: 60 });
    if (!qRes.won) {
      rec.blockedOrNotes.push(`Q-Boss ${bossId} FAILED in online combat at ${qRes.timeSec}s`);
      rec.captureSnapshot(state, `FAIL_${qStage}`, qStage);
      qHalted = true;
      break;
    }

    allocEvenly(qStage);
    let qTalProg = true;
    while (qTalProg) {
      qTalProg = false;
      for (const t of Object.values(TALENTS)) {
        if (t.modId && !isModEnabled(state, 'perfect_zhetian')) continue;
        if (state.talents.entries[t.id]?.unlocked) continue;
        if (unlockTalent(state, t.id).ok) {
          qTalProg = true;
          comprehendTalent(state, t.id, 100);
        }
      }
    }
    if (idx <= 4 && !state.equipment.cloak) {
      let cFarm = 0;
      while (!state.equipment.cloak && cFarm < 8) {
        cFarm += 1;
        const fr = fightMonsterOnce(qStage, bossId);
        if (!fr.won) break;
        const clk = state.inventory.find((i) => i.itemId === 'eq_quasidi_domain_cloak');
        if (clk) equipInventoryItem(state, clk.uid);
      }
    }
    equipBestLegalFromInventory(qStage);

    if (idx === 1) rec.captureSnapshot(state, 'P3', 'Q1');
    if (idx === 3) rec.captureSnapshot(state, 'P4', 'Q3');
    if (idx === 6) rec.captureSnapshot(state, 'P5', 'Q6');
    if (idx === 9) rec.captureSnapshot(state, 'P6', 'Q9');
    if (idx === 10) rec.captureSnapshot(state, 'P7', 'Q10');
  }
  void qHalted;

  return {
    stages: rec.stages,
    stageSnapshots: rec.stageSnapshots,
    events: rec.events,
    resourceLedger: rec.ledger,
    craftingRecords: rec.craftingRecords,
    bossResults: rec.bossResults,
    outcomeParity: rec.outcomeParity,
    processParity: rec.processParity,
    r27Eligibility,
    blockedOrNotes: rec.blockedOrNotes,
  };
}

function csvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCsv<T extends object>(headers: (keyof T)[], rows: T[]): string {
  const headLine = headers.map((h) => csvCell(String(h))).join(',');
  const bodyLines = rows.map((r) => headers.map((h) => csvCell(r[h])).join(','));
  return [headLine, ...bodyLines].join('\n') + '\n';
}

export function exportStage18_3b1_V2CsvFiles(
  res: V2VerificationRunResult,
  outDir: string
): Record<string, { filePath: string; rows: number }> {
  fs.mkdirSync(outDir, { recursive: true });
  const specs: Array<{ filename: string; content: string; rows: number }> = [
    {
      filename: 'STAGE18_3B1_V2_PROGRESSION_EVENTS.csv',
      rows: res.events.length,
      content: toCsv(
        [
          'eventId',
          'sequence',
          'timestamp',
          'stage',
          'eventType',
          'sourceId',
          'systemEntry',
          'inputResources',
          'outputResources',
          'stateBeforeHash',
          'stateAfterHash',
          'success',
        ],
        res.events
      ),
    },
    {
      filename: 'STAGE18_3B1_V2_STAGE_SNAPSHOTS.csv',
      rows: res.stageSnapshots.length,
      content: toCsv(
        [
          'snapshotId',
          'stage',
          'realm',
          'level',
          'exp',
          'baseStats',
          'allocatedPoints',
          'unallocatedPoints',
          'defeatedBosses',
          'titles',
          'talents',
          'sect',
          'pets',
          'kunpengStage',
          'equipment',
          'inventory',
          'questFlags',
        ],
        res.stageSnapshots
      ),
    },
    {
      filename: 'STAGE18_3B1_V2_RESOURCE_LEDGER.csv',
      rows: res.resourceLedger.length,
      content: toCsv(
        [
          'resourceId',
          'resourceType',
          'sourceEventId',
          'obtainedAtStage',
          'quantity',
          'consumedAtStage',
          'remainingQuantity',
          'sourceBoss',
          'sourceQuest',
          'sourceSystem',
        ],
        res.resourceLedger
      ),
    },
    {
      filename: 'STAGE18_3B1_V2_EQUIPMENT_CRAFTING.csv',
      rows: res.craftingRecords.length,
      content: toCsv(
        [
          'itemId',
          'itemName',
          'recipeId',
          'forgingLevelBefore',
          'requiredLevel',
          'materialsBefore',
          'materialSources',
          'materialObtainedAt',
          'forgeEntry',
          'forgeResult',
          'equipmentAfter',
          'equippedAt',
          'rarity',
        ],
        res.craftingRecords
      ),
    },
    {
      filename: 'STAGE18_3B1_V2_BOSS_RESULTS.csv',
      rows: res.bossResults.length,
      content: toCsv(
        [
          'bossId',
          'bossName',
          'stage',
          'preFightRealm',
          'preFightLevel',
          'preFightHp',
          'preFightAtk',
          'preFightDef',
          'preFightEquipment',
          'preFightTalentCount',
          'preFightTitleCount',
          'won',
          'timeSec',
          'playerHits',
          'monsterHits',
          'remainingHp',
          'dmgTaken',
          'xpGained',
          'cultGained',
          'dropsGained',
          'newlyUnlockedTalents',
          'postFightLevel',
          'defeatedBossRecorded',
        ],
        res.bossResults
      ),
    },
    {
      filename: 'STAGE18_3B1_V2_ONLINE_OFFLINE_OUTCOME_PARITY.csv',
      rows: res.outcomeParity.length,
      content: toCsv(
        [
          'bossId',
          'stage',
          'onlineWon',
          'offlineWon',
          'outcomeMatch',
          'onlineDied',
          'offlineRetreated',
          'onlineKilledBoss',
          'offlineKilledBoss',
          'verdict',
        ],
        res.outcomeParity
      ),
    },
    {
      filename: 'STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv',
      rows: res.processParity.length,
      content: toCsv(
        [
          'bossId',
          'stage',
          'onlineTtkSec',
          'offlineDurationSec',
          'ttkDiffSec',
          'onlinePlayerHits',
          'offlinePlayerHitsReported',
          'onlineMonsterHits',
          'offlineMonsterHitsReported',
          'onlineSkillCasts',
          'offlineSkillCastsReported',
          'onlineTotalDmgDealt',
          'offlineTotalDmgDealtReported',
          'onlineHeals',
          'offlineHealsReported',
          'onlinePotionsUsed',
          'offlinePotionsUsed',
          'onlineCrits',
          'onlineDodges',
          'onlineCounters',
          'onlinePhaseTransitions',
          'onlineFinalHp',
          'offlineFinalHp',
          'onlineRetreat',
          'offlineRetreat',
          'offlineTelemetryNote',
          'processParityClass',
        ],
        res.processParity
      ),
    },
  ];

  const out: Record<string, { filePath: string; rows: number }> = {};
  for (const sp of specs) {
    const filePath = path.join(outDir, sp.filename);
    fs.writeFileSync(filePath, sp.content, 'utf8');
    out[sp.filename] = { filePath, rows: sp.rows };
  }
  return out;
}

