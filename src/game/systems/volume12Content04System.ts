import {
  checkGlobalSaveWriteAccess,
  checkV12OperationAuthority,
  ensureVolume12State,
  getDeterministicStateNow,
} from './volume12System';
import { addItemToInventory, getItemCount } from './inventorySystem';
import { isModEnabled, VOLUME12_C04_RUNTIME_SIDE_QUESTS } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import {
  V12_C04_EMPEROR_TRACER_TITLE_NAME,
  V12_C04_PLATEAU_KNOWER_TITLE_NAME,
} from '../data/titlesData';
import {
  VOLUME12_C04_ACHIEVEMENT_MAP,
  VOLUME12_C04_ACHIEVEMENTS,
  VOLUME12_C04_CHAPTER_CHALLENGE_MAP,
  VOLUME12_C04_CHAPTER_CHALLENGES,
  VOLUME12_C04_CHAPTER_META,
  VOLUME12_C04_CHAPTER_META_MAP,
  VOLUME12_C04_CORE_BOSS_MECH_MAP,
  VOLUME12_C04_CORE_BOSS_MECHANICS,
  VOLUME12_C04_EVIDENCE_BY_NODE_MAP,
  VOLUME12_C04_EVIDENCE_SPEC_MAP,
  VOLUME12_C04_EVIDENCE_SPECS,
  VOLUME12_C04_FROZEN_BUDGET,
  VOLUME12_C04_HIDDEN_EVENT_BY_NODE_MAP,
  VOLUME12_C04_HIDDEN_EVENT_MAP,
  VOLUME12_C04_HIDDEN_EVENTS,
  VOLUME12_C04_LEGACY_NODE_ID_SET,
  VOLUME12_C04_MAIN_QUEST_MAP,
  VOLUME12_C04_MAIN_QUESTS,
  VOLUME12_C04_MONSTER_MAP,
  VOLUME12_C04_MONSTERS,
  VOLUME12_C04_NEW_BOSS_ID_SET,
  VOLUME12_C04_NODE_MAP,
  VOLUME12_C04_NODES,
  VOLUME12_C04_PREP_ENTRIES,
  VOLUME12_C04_PUZZLE_MAP,
  VOLUME12_C04_PUZZLES,
  VOLUME12_C04_RELIC_MAP,
  VOLUME12_C04_RELICS,
  VOLUME12_C04_REPEAT_NODE_MAP,
  VOLUME12_C04_REPEAT_NODES,
  VOLUME12_C04_REWARD_LEDGER,
  VOLUME12_C04_REWARD_LEDGER_MAP,
  VOLUME12_C04_SIDE_QUEST_MAP,
  VOLUME12_C04_SIDE_QUESTS,
  VOLUME12_C04_TEN_PALACE_MECH_MAP,
  VOLUME12_C04_TEN_PALACE_MECHANICS,
  VOLUME12_C04_TITLE_MAP,
  VOLUME12_C04_TITLES,
  VOLUME12_C04_VALID_PREP_FLAG_SET,
  type Volume12C04AchievementConfig,
  type Volume12C04ChapterChallengeConfig,
  type Volume12C04ChapterMeta,
  type Volume12C04CoreBossMechConfig,
  type Volume12C04EvidenceSpec,
  type Volume12C04HiddenEventConfig,
  type Volume12C04MainQuestConfig,
  type Volume12C04MonsterConfig,
  type Volume12C04NodeConfig,
  type Volume12C04PrepEntry,
  type Volume12C04PuzzleConfig,
  type Volume12C04RelicConfig,
  type Volume12C04RepeatNodeConfig,
  type Volume12C04RewardLedgerEntry,
  type Volume12C04SideQuestConfig,
  type Volume12C04TenPalaceMechConfig,
  type Volume12C04TitleConfig,
} from '../data/volume12Content04Data';
import type {
  ExplorationNodeDefinition,
  GameState,
  InventoryItem,
  PuzzleDefinition,
  QuestDefinition,
  Volume12C04ActivationStage,
  Volume12C04ChapterChallengeEntry,
  Volume12C04PuzzleProgressEntry,
  Volume12C04SettledSourceRecord,
  Volume12C04SideQuestEntry,
} from '../types';

export {
  VOLUME12_C04_ACHIEVEMENT_MAP,
  VOLUME12_C04_ACHIEVEMENTS,
  VOLUME12_C04_CHAPTER_CHALLENGE_MAP,
  VOLUME12_C04_CHAPTER_CHALLENGES,
  VOLUME12_C04_CHAPTER_META,
  VOLUME12_C04_CHAPTER_META_MAP,
  VOLUME12_C04_CORE_BOSS_MECH_MAP,
  VOLUME12_C04_CORE_BOSS_MECHANICS,
  VOLUME12_C04_EVIDENCE_BY_NODE_MAP,
  VOLUME12_C04_EVIDENCE_SPEC_MAP,
  VOLUME12_C04_EVIDENCE_SPECS,
  VOLUME12_C04_FROZEN_BUDGET,
  VOLUME12_C04_HIDDEN_EVENT_BY_NODE_MAP,
  VOLUME12_C04_HIDDEN_EVENT_MAP,
  VOLUME12_C04_HIDDEN_EVENTS,
  VOLUME12_C04_LEGACY_NODE_ID_SET,
  VOLUME12_C04_MAIN_QUEST_MAP,
  VOLUME12_C04_MAIN_QUESTS,
  VOLUME12_C04_MONSTER_MAP,
  VOLUME12_C04_MONSTERS,
  VOLUME12_C04_NEW_BOSS_ID_SET,
  VOLUME12_C04_NODE_MAP,
  VOLUME12_C04_NODES,
  VOLUME12_C04_PREP_ENTRIES,
  VOLUME12_C04_PUZZLE_MAP,
  VOLUME12_C04_PUZZLES,
  VOLUME12_C04_RELIC_MAP,
  VOLUME12_C04_RELICS,
  VOLUME12_C04_REPEAT_NODE_MAP,
  VOLUME12_C04_REPEAT_NODES,
  VOLUME12_C04_REWARD_LEDGER,
  VOLUME12_C04_REWARD_LEDGER_MAP,
  VOLUME12_C04_RUNTIME_SIDE_QUESTS,
  VOLUME12_C04_SIDE_QUEST_MAP,
  VOLUME12_C04_SIDE_QUESTS,
  VOLUME12_C04_TEN_PALACE_MECH_MAP,
  VOLUME12_C04_TEN_PALACE_MECHANICS,
  VOLUME12_C04_TITLE_MAP,
  VOLUME12_C04_TITLES,
  VOLUME12_C04_VALID_PREP_FLAG_SET,
};

export const VOLUME12_C04_CURRENT_ACTIVE_STAGES: ReadonlySet<Volume12C04ActivationStage> = new Set([
  'LEGACY_ACTIVE',
  'IMPL-A',
  'IMPL-B',
  'IMPL-C',
]);

export function isV12C04StageActivatedInBuild(stage: Volume12C04ActivationStage): boolean {
  return VOLUME12_C04_CURRENT_ACTIVE_STAGES.has(stage);
}

export function isV12C04BossActivatedInBuild(monsterId: string): boolean {
  if (typeof monsterId !== 'string' || !monsterId) return false;
  if (VOLUME12_C04_NEW_BOSS_ID_SET.has(monsterId)) {
    return isV12C04StageActivatedInBuild('IMPL-B');
  }
  const m = getV12C04MonsterConfig(monsterId);
  if (!m) return true;
  return isV12C04StageActivatedInBuild(m.activationStage);
}

// =========================================================================
// E1. Config Query Layer (Missing/Unknown IDs Safely Return null)
// =========================================================================

export function getV12C04ChapterMetaByMapId(mapId: string): Volume12C04ChapterMeta | null {
  if (typeof mapId !== 'string' || !mapId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_CHAPTER_META_MAP, mapId)
    ? VOLUME12_C04_CHAPTER_META_MAP[mapId]
    : null;
}

export function getV12C04NodeConfig(nodeId: string): Volume12C04NodeConfig | null {
  if (typeof nodeId !== 'string' || !nodeId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_NODE_MAP, nodeId)
    ? VOLUME12_C04_NODE_MAP[nodeId]
    : null;
}

export function getV12C04MainQuestConfig(questId: string): Volume12C04MainQuestConfig | null {
  if (typeof questId !== 'string' || !questId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_MAIN_QUEST_MAP, questId)
    ? VOLUME12_C04_MAIN_QUEST_MAP[questId]
    : null;
}

export function getV12C04ChapterChallengeConfig(
  challengeId: string
): Volume12C04ChapterChallengeConfig | null {
  if (typeof challengeId !== 'string' || !challengeId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_CHAPTER_CHALLENGE_MAP, challengeId)
    ? VOLUME12_C04_CHAPTER_CHALLENGE_MAP[challengeId]
    : null;
}

export function getV12C04SideQuestConfig(questId: string): Volume12C04SideQuestConfig | null {
  if (typeof questId !== 'string' || !questId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_SIDE_QUEST_MAP, questId)
    ? VOLUME12_C04_SIDE_QUEST_MAP[questId]
    : null;
}

export function getV12C04PuzzleConfig(puzzleId: string): Volume12C04PuzzleConfig | null {
  if (typeof puzzleId !== 'string' || !puzzleId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_PUZZLE_MAP, puzzleId)
    ? VOLUME12_C04_PUZZLE_MAP[puzzleId]
    : null;
}

export function getV12C04HiddenEventConfig(eventId: string): Volume12C04HiddenEventConfig | null {
  if (typeof eventId !== 'string' || !eventId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_HIDDEN_EVENT_MAP, eventId)
    ? VOLUME12_C04_HIDDEN_EVENT_MAP[eventId]
    : null;
}

export function getV12C04HiddenEventByNodeId(nodeId: string): Volume12C04HiddenEventConfig | null {
  if (typeof nodeId !== 'string' || !nodeId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_HIDDEN_EVENT_BY_NODE_MAP, nodeId)
    ? VOLUME12_C04_HIDDEN_EVENT_BY_NODE_MAP[nodeId]
    : null;
}

export function getV12C04RepeatNodeConfig(nodeId: string): Volume12C04RepeatNodeConfig | null {
  if (typeof nodeId !== 'string' || !nodeId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_REPEAT_NODE_MAP, nodeId)
    ? VOLUME12_C04_REPEAT_NODE_MAP[nodeId]
    : null;
}

export function getV12C04MonsterConfig(monsterId: string): Volume12C04MonsterConfig | null {
  if (typeof monsterId !== 'string' || !monsterId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_MONSTER_MAP, monsterId)
    ? VOLUME12_C04_MONSTER_MAP[monsterId]
    : null;
}

export function getV12C04RelicConfig(relicId: string): Volume12C04RelicConfig | null {
  if (typeof relicId !== 'string' || !relicId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_RELIC_MAP, relicId)
    ? VOLUME12_C04_RELIC_MAP[relicId]
    : null;
}

export function getV12C04AchievementConfig(
  achievementId: string
): Volume12C04AchievementConfig | null {
  if (typeof achievementId !== 'string' || !achievementId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_ACHIEVEMENT_MAP, achievementId)
    ? VOLUME12_C04_ACHIEVEMENT_MAP[achievementId]
    : null;
}

export function getV12C04TitleConfig(titleId: string): Volume12C04TitleConfig | null {
  if (typeof titleId !== 'string' || !titleId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_TITLE_MAP, titleId)
    ? VOLUME12_C04_TITLE_MAP[titleId]
    : null;
}

export function getV12C04EvidenceSpecByNodeId(nodeId: string): Volume12C04EvidenceSpec | null {
  if (typeof nodeId !== 'string' || !nodeId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_EVIDENCE_BY_NODE_MAP, nodeId)
    ? VOLUME12_C04_EVIDENCE_BY_NODE_MAP[nodeId]
    : null;
}

export function getV12C04RewardSourceSpec(
  sourceKey: string
): Volume12C04RewardLedgerEntry | null {
  if (typeof sourceKey !== 'string' || !sourceKey) return null;
  if (Object.prototype.hasOwnProperty.call(VOLUME12_C04_REWARD_LEDGER_MAP, sourceKey)) {
    return VOLUME12_C04_REWARD_LEDGER_MAP[sourceKey];
  }
  const nodeCfg = getV12C04NodeConfig(sourceKey);
  if (nodeCfg && !nodeCfg.isLegacyPreserved) {
    return VOLUME12_C04_REWARD_LEDGER_MAP[nodeCfg.settlementSourceId] ?? null;
  }
  const puzCfg = getV12C04PuzzleConfig(sourceKey);
  if (puzCfg?.settlementSourceId) {
    return VOLUME12_C04_REWARD_LEDGER_MAP[puzCfg.settlementSourceId] ?? null;
  }
  const sqCfg = getV12C04SideQuestConfig(sourceKey);
  if (sqCfg) {
    return VOLUME12_C04_REWARD_LEDGER_MAP[sqCfg.settlementSourceId] ?? null;
  }
  const achCfg = getV12C04AchievementConfig(sourceKey);
  if (achCfg) {
    return VOLUME12_C04_REWARD_LEDGER_MAP[achCfg.settlementSourceId] ?? null;
  }
  return null;
}

export function getV12C04PrepEntriesForBoss(bossId: string): readonly Volume12C04PrepEntry[] {
  if (typeof bossId !== 'string' || !bossId) return [];
  return VOLUME12_C04_PREP_ENTRIES.filter((p) => p.targetBossId === bossId);
}

// =========================================================================
// E2. State & Entitlement Queries
// =========================================================================

export function isV12C04NodeCompleted(state: GameState, nodeId: string): boolean {
  const cfg = getV12C04NodeConfig(nodeId);
  if (!cfg) return false;
  return (
    Boolean(state.exploration?.completedNodes?.includes(nodeId)) ||
    Boolean(state.volume12?.c04CompletedNodes?.includes(nodeId))
  );
}

export function isV12C04SideQuestClaimed(state: GameState, questId: string): boolean {
  const cfg = getV12C04SideQuestConfig(questId);
  if (!cfg) return false;
  return (
    state.quests?.[questId]?.status === 'claimed' ||
    state.volume12?.c04SideQuests?.[questId]?.status === 'claimed'
  );
}

export function getV12C04SideQuestState(
  state: GameState,
  questId: string
): {
  registered: boolean;
  status: 'unaccepted' | 'active' | 'completed' | 'claimed';
  record: Volume12C04SideQuestEntry | null;
  relicCollected: boolean;
  pendingRelicId: string | null;
} {
  const cfg = getV12C04SideQuestConfig(questId);
  if (!cfg) {
    return {
      registered: false,
      status: 'unaccepted',
      record: null,
      relicCollected: false,
      pendingRelicId: null,
    };
  }
  const qEntry = state.quests?.[questId];
  const rec = state.volume12?.c04SideQuests?.[questId] ?? null;
  const status =
    qEntry?.status ??
    rec?.status ??
    'unaccepted';
  const relicCollected = Boolean(state.volume12?.c04Relics?.[cfg.rewards.relicId]);
  const ledgerEntry = VOLUME12_C04_REWARD_LEDGER_MAP[cfg.settlementSourceId];
  const settledRec = ledgerEntry
    ? state.volume12?.c04SettledSources?.[ledgerEntry.settlementSourceId]
    : undefined;
  const pendingRelicId = relicCollected
    ? null
    : (settledRec?.pendingRelicId ?? rec?.pendingRelicId ?? null);

  return {
    registered: true,
    status,
    record: rec,
    relicCollected,
    pendingRelicId,
  };
}

export function isV12C04PuzzleSolved(state: GameState, puzzleId: string): boolean {
  const cfg = getV12C04PuzzleConfig(puzzleId);
  if (!cfg) return false;
  return (
    Boolean(state.exploration?.puzzles?.[puzzleId]?.solved) ||
    Boolean(state.volume12?.c04PuzzleProgress?.[puzzleId]?.cleared)
  );
}

export function getV12C04PuzzleState(
  state: GameState,
  puzzleId: string
): {
  registered: boolean;
  completedStagesCount: number;
  stagesCount: number;
  solved: boolean;
  partialPrepUnlocked: boolean;
  fullPrepUnlocked: boolean;
  record: Volume12C04PuzzleProgressEntry | null;
} {
  const cfg = getV12C04PuzzleConfig(puzzleId);
  if (!cfg) {
    return {
      registered: false,
      completedStagesCount: 0,
      stagesCount: 0,
      solved: false,
      partialPrepUnlocked: false,
      fullPrepUnlocked: false,
      record: null,
    };
  }
  const expProg = state.exploration?.puzzles?.[puzzleId];
  const c04Prog = state.volume12?.c04PuzzleProgress?.[puzzleId] ?? null;
  const completedStagesCount = Math.max(
    expProg?.solved ? cfg.stagesCount : (expProg?.currentStage ?? 0),
    c04Prog?.completedStages?.length ?? 0
  );
  const solved = Boolean(expProg?.solved || c04Prog?.cleared);
  const partialPrepUnlocked =
    cfg.partialPrepThreshold !== null && completedStagesCount >= cfg.partialPrepThreshold;
  const fullPrepUnlocked = solved || completedStagesCount >= cfg.stagesCount;

  return {
    registered: true,
    completedStagesCount,
    stagesCount: cfg.stagesCount,
    solved,
    partialPrepUnlocked,
    fullPrepUnlocked,
    record: c04Prog,
  };
}

export function isV12C04HiddenEventCompleted(state: GameState, eventId: string): boolean {
  const cfg = getV12C04HiddenEventConfig(eventId);
  if (!cfg) return false;
  return (
    Boolean(state.volume12?.c04HiddenEventsCompleted?.includes(eventId)) ||
    isV12C04NodeCompleted(state, cfg.nodeId)
  );
}

export function computeV12C04RepeatCooldownReadyAt(
  completedAtMs: number,
  cooldownSec: number
): number | null {
  if (
    typeof completedAtMs !== 'number' ||
    !Number.isFinite(completedAtMs) ||
    completedAtMs <= 0 ||
    typeof cooldownSec !== 'number' ||
    !Number.isFinite(cooldownSec) ||
    cooldownSec < 0
  ) {
    return null;
  }
  return Math.floor(completedAtMs) + Math.floor(cooldownSec * 1000);
}

export function getV12C04RepeatNodeCooldownState(
  state: GameState,
  nodeId: string,
  now?: number
): {
  registered: boolean;
  readyAtMs: number;
  remainingSec: number;
  onCooldown: boolean;
} {
  const rep = getV12C04RepeatNodeConfig(nodeId);
  if (!rep) {
    return { registered: false, readyAtMs: 0, remainingSec: 0, onCooldown: false };
  }
  const effectiveNow = now ?? getDeterministicStateNow(state);
  const expCd = state.exploration?.repeatableCooldowns?.[nodeId] ?? 0;
  const c04Cd = state.volume12?.c04RepeatCooldowns?.[nodeId] ?? 0;
  const readyAtMs = Math.max(expCd, c04Cd);
  const remainingSec =
    readyAtMs > 0 && effectiveNow > 0 && readyAtMs > effectiveNow
      ? Math.ceil((readyAtMs - effectiveNow) / 1000)
      : 0;
  return {
    registered: true,
    readyAtMs,
    remainingSec,
    onCooldown: remainingSec > 0,
  };
}

export function getV12C04PuzzleGrantFlags(
  puzzleId: string,
  completedStageCount: number
): string[] {
  const puz = getV12C04PuzzleConfig(puzzleId);
  if (!puz || completedStageCount <= 0) return [];
  const flags = new Set<string>();
  for (const entry of VOLUME12_C04_PREP_ENTRIES) {
    if (entry.sourceId !== puzzleId) continue;
    const reqStages = entry.requiredStageCount ?? puz.stagesCount;
    if (completedStageCount >= reqStages) {
      flags.add(entry.flagId);
    }
  }
  if (puz.partialPrepThreshold !== null && completedStageCount >= puz.partialPrepThreshold) {
    if (puz.partialCompletionFlag) flags.add(puz.partialCompletionFlag);
    for (const f of puz.grantsPrepOnPartial2 ?? []) {
      flags.add(f);
    }
  }
  if (completedStageCount >= puz.stagesCount) {
    if (puz.completionFlag) flags.add(puz.completionFlag);
    for (const f of puz.grantsPrep ?? []) {
      flags.add(f);
    }
    for (const f of puz.grantsPrepOnFull ?? []) {
      flags.add(f);
    }
  }
  return Array.from(flags);
}

export function hasV12C04PrepFlag(state: GameState, flagId: string): boolean {
  if (!flagId || !VOLUME12_C04_VALID_PREP_FLAG_SET.has(flagId)) return false;
  return (
    Boolean(state.lore?.plotFlags?.includes(flagId)) ||
    Boolean(state.volume12?.c04PrepFlags?.includes(flagId))
  );
}

export function getV12C04PrepStatusForBoss(
  state: GameState,
  bossId: string
): {
  bossId: string;
  entries: readonly (Volume12C04PrepEntry & { unlocked: boolean })[];
  unlockedCount: number;
  totalCount: number;
  combatEffectsActivated: boolean;
} {
  const entries = getV12C04PrepEntriesForBoss(bossId).map((e) => ({
    ...e,
    unlocked: hasV12C04PrepFlag(state, e.flagId),
  }));
  return {
    bossId,
    entries,
    unlockedCount: entries.filter((e) => e.unlocked).length,
    totalCount: entries.length,
    combatEffectsActivated: isV12C04StageActivatedInBuild('IMPL-B'),
  };
}

export function getV12C04ChapterChallengeStatus(
  state: GameState,
  challengeId: string
): {
  registered: boolean;
  config: Volume12C04ChapterChallengeConfig | null;
  record: Volume12C04ChapterChallengeEntry | null;
  defeatedTargetCount: number;
  requiredTargetCount: number;
  cleared: boolean;
  combatActivatedInBuild: boolean;
  pendingStage: 'IMPL-B';
} {
  const cfg = getV12C04ChapterChallengeConfig(challengeId);
  if (!cfg) {
    return {
      registered: false,
      config: null,
      record: null,
      defeatedTargetCount: 0,
      requiredTargetCount: 0,
      cleared: false,
      combatActivatedInBuild: false,
      pendingStage: 'IMPL-B',
    };
  }
  const rec = state.volume12?.c04ChapterChallenges?.[challengeId] ?? null;
  const combatActivatedInBuild = isV12C04StageActivatedInBuild('IMPL-B');
  let defeatedTargetCount = 0;
  for (const mId of cfg.targetMonsterIds) {
    const kills = rec?.defeatedMonsters?.[mId] ?? 0;
    if (kills > 0 || (combatActivatedInBuild && state.defeatedBosses.includes(mId))) {
      defeatedTargetCount += 1;
    }
  }
  const requiredTargetCount = cfg.requiredCount ?? cfg.targetMonsterIds.length;
  const cleared = Boolean(rec?.cleared) && defeatedTargetCount >= requiredTargetCount;
  return {
    registered: true,
    config: cfg,
    record: rec,
    defeatedTargetCount,
    requiredTargetCount,
    cleared,
    combatActivatedInBuild,
    pendingStage: 'IMPL-B',
  };
}

export function getV12C04AllChapterChallengeStatuses(state: GameState) {
  return VOLUME12_C04_CHAPTER_CHALLENGES.map((c) => getV12C04ChapterChallengeStatus(state, c.challengeId));
}

// =========================================================================
// E3. Reward Ledger & Phased Settlement (IMPL-A Pays Ordinary, Defers L2/Relics/Achievements)
// =========================================================================

export function getV12C04LegalCollectedRelicIds(state: GameState): string[] {
  const relicsMap = state.volume12?.c04Relics ?? {};
  return VOLUME12_C04_RELICS.filter((r) => Boolean(relicsMap[r.relicId])).map((r) => r.relicId);
}

export function isV12C04SourceLegallyCompleted(
  state: GameState,
  sourceKey: string
): boolean {
  const entry = getV12C04RewardSourceSpec(sourceKey);
  if (!entry) return false;
  const v12 = state.volume12;
  const settledRec = v12?.c04SettledSources?.[entry.settlementSourceId];

  if (entry.sourceCategory === 'side_quest') {
    const sqCfg = getV12C04SideQuestConfig(entry.sourceRef);
    if (!sqCfg) return false;
    const qEntry = state.quests?.[sqCfg.questId];
    const c04Sq = v12?.c04SideQuests?.[sqCfg.questId];
    if (qEntry) {
      if (qEntry.status !== 'claimed') return false;
      const hasProof =
        Boolean(settledRec?.normalSettled) ||
        Boolean(state.lore?.plotFlags?.includes(sqCfg.rewards.completionFlag)) ||
        Boolean(v12?.c04PrepFlags?.includes(sqCfg.rewards.completionFlag)) ||
        (sqCfg.objectives.length > 0 &&
          sqCfg.objectives.every((obj, idx) => (qEntry.progress?.[idx] ?? 0) >= obj.required));
      return hasProof;
    }
    return (
      c04Sq?.status === 'claimed' &&
      Boolean(settledRec?.normalSettled) &&
      sqCfg.objectives.every((obj) => isV12C04NodeCompleted(state, obj.targetId))
    );
  }

  if (entry.sourceCategory === 'puzzle_independent') {
    const puzCfg = getV12C04PuzzleConfig(entry.sourceRef);
    if (!puzCfg) return false;
    return (
      isV12C04PuzzleSolved(state, puzCfg.puzzleId) &&
      (Boolean(settledRec?.normalSettled) ||
        Boolean(state.lore?.plotFlags?.includes(puzCfg.completionFlag)))
    );
  }

  if (entry.sourceCategory === 'collection_achievement') {
    const achCfg = getV12C04AchievementConfig(entry.sourceRef);
    if (!achCfg) return false;
    return (
      Boolean(v12?.c04CollectionAchievements?.[achCfg.achievementId]?.rewarded) &&
      getV12C04LegalCollectedRelicIds(state).length >= achCfg.requiredRelicCount
    );
  }

  const nodeCfg = getV12C04NodeConfig(entry.sourceRef);
  if (!nodeCfg || nodeCfg.isLegacyPreserved) return false;
  if (!isV12C04NodeCompleted(state, nodeCfg.nodeId)) return false;
  if (entry.sourceCategory === 'node_hidden') {
    const he = getV12C04HiddenEventByNodeId(nodeCfg.nodeId);
    if (he && !isV12C04HiddenEventCompleted(state, he.eventId)) return false;
  }
  return (
    Boolean(settledRec?.normalSettled) ||
    (nodeCfg.oneTimeRewards.plotFlags.length > 0 &&
      nodeCfg.oneTimeRewards.plotFlags.every((f) => Boolean(state.lore?.plotFlags?.includes(f))))
  );
}

export function syncV12C04CollectionTitles(state: GameState, now?: number): string[] {
  if (!isV12C04StageActivatedInBuild('IMPL-C')) return [];
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) return [];
  const effectiveNow = Math.max(1, Math.floor(now ?? getDeterministicStateNow(state)));
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '同步 CONTENT-04 收藏称号');
  if (!writeGate.allowed) return [];

  if (!Array.isArray(state.combatBuild.unlockedTitles)) {
    state.combatBuild.unlockedTitles = [];
  }
  const legalRelics = getV12C04LegalCollectedRelicIds(state).length;
  const achMap = state.volume12.c04CollectionAchievements ?? {};
  const newlyUnlocked: string[] = [];

  const chg = getV12C04ChapterChallengeStatus(state, 'chg_v12_c04_ten_palaces');
  const allTenPalacesDefeated =
    Boolean(chg.config) &&
    chg.cleared &&
    chg.config!.targetMonsterIds.every(
      (mId) =>
        (chg.record?.defeatedMonsters?.[mId] ?? 0) >= 1 || Boolean(state.defeatedBosses?.includes(mId))
    );

  if (
    legalRelics >= 8 &&
    Boolean(achMap.ach_v12_c04_eternal_tracer?.rewarded) &&
    allTenPalacesDefeated &&
    !state.combatBuild.unlockedTitles.includes(V12_C04_EMPEROR_TRACER_TITLE_NAME)
  ) {
    state.combatBuild.unlockedTitles.push(V12_C04_EMPEROR_TRACER_TITLE_NAME);
    newlyUnlocked.push(V12_C04_EMPEROR_TRACER_TITLE_NAME);
  }

  if (
    legalRelics >= 12 &&
    Boolean(achMap.ach_v12_c04_plateau_witness?.rewarded) &&
    !state.combatBuild.unlockedTitles.includes(V12_C04_PLATEAU_KNOWER_TITLE_NAME)
  ) {
    state.combatBuild.unlockedTitles.push(V12_C04_PLATEAU_KNOWER_TITLE_NAME);
    newlyUnlocked.push(V12_C04_PLATEAU_KNOWER_TITLE_NAME);
  }

  return newlyUnlocked;
}

export function syncV12C04CollectionAchievements(
  state: GameState,
  now?: number
): {
  unlockedAchievements: string[];
  copperGranted: number;
  unlockedTitles: string[];
} {
  if (!isV12C04StageActivatedInBuild('IMPL-C')) {
    return { unlockedAchievements: [], copperGranted: 0, unlockedTitles: [] };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return { unlockedAchievements: [], copperGranted: 0, unlockedTitles: [] };
  }
  const effectiveNow = Math.max(1, Math.floor(now ?? getDeterministicStateNow(state)));
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '结算 CONTENT-04 收藏成就');
  if (!writeGate.allowed) {
    return { unlockedAchievements: [], copperGranted: 0, unlockedTitles: [] };
  }

  const v12 = ensureVolume12State(state);
  if (!v12.c04CollectionAchievements) v12.c04CollectionAchievements = {};
  if (!v12.c04SettledSources) v12.c04SettledSources = {};

  const legalRelicCount = getV12C04LegalCollectedRelicIds(state).length;
  const unlockedAchievements: string[] = [];
  let copperGranted = 0;

  for (const ach of VOLUME12_C04_ACHIEVEMENTS) {
    if (legalRelicCount < ach.requiredRelicCount) continue;
    const achRec = v12.c04CollectionAchievements[ach.achievementId];
    const settledRec = v12.c04SettledSources[ach.settlementSourceId];
    if (achRec?.rewarded || settledRec?.normalSettled) {
      if (!achRec?.rewarded) {
        v12.c04CollectionAchievements[ach.achievementId] = {
          unlockedAt: achRec?.unlockedAt && achRec.unlockedAt > 0 ? achRec.unlockedAt : (settledRec?.settledAt ?? effectiveNow),
          rewarded: true,
        };
      }
      if (!settledRec?.normalSettled) {
        v12.c04SettledSources[ach.settlementSourceId] = {
          settlementSourceId: ach.settlementSourceId,
          settledAt: achRec?.unlockedAt && achRec.unlockedAt > 0 ? achRec.unlockedAt : effectiveNow,
          copper: ach.rewardCopper,
          category: 'collection_achievement',
          normalSettled: true,
          l2Settled: true,
          pendingL2Qty: 0,
          relicSettled: true,
          pendingRelicId: null,
        };
      }
      continue;
    }

    v12.c04CollectionAchievements[ach.achievementId] = {
      unlockedAt: effectiveNow,
      rewarded: true,
    };
    state.copper += ach.rewardCopper;
    copperGranted += ach.rewardCopper;
    v12.c04SettledSources[ach.settlementSourceId] = {
      settlementSourceId: ach.settlementSourceId,
      settledAt: effectiveNow,
      copper: ach.rewardCopper,
      category: 'collection_achievement',
      normalSettled: true,
      l2Settled: true,
      pendingL2Qty: 0,
      relicSettled: true,
      pendingRelicId: null,
    };
    grantPlotFlag(state, `flag_v12_c04_${ach.achievementId}_rewarded`);
    unlockedAchievements.push(ach.achievementId);
  }

  const unlockedTitles = syncV12C04CollectionTitles(state, effectiveNow);
  return { unlockedAchievements, copperGranted, unlockedTitles };
}

export interface GrantUniqueV12C04RelicResult {
  ok: boolean;
  granted: boolean;
  alreadyOwned: boolean;
  relicId: string | null;
  relicName?: string;
  unlockedAchievements: string[];
  unlockedTitles: string[];
  reason: string;
}

export function grantUniqueV12C04Relic(
  state: GameState,
  sourceQuestId: string,
  now?: number
): GrantUniqueV12C04RelicResult {
  if (!isV12C04StageActivatedInBuild('IMPL-C')) {
    return {
      ok: false,
      granted: false,
      alreadyOwned: false,
      relicId: null,
      unlockedAchievements: [],
      unlockedTitles: [],
      reason: 'IMPL-C 尚未启用核心遗物收录系统。',
    };
  }
  const effectiveNow = Math.max(1, Math.floor(now ?? getDeterministicStateNow(state)));
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '收录 CONTENT-04 核心遗物');
  if (!writeGate.allowed) {
    return {
      ok: false,
      granted: false,
      alreadyOwned: false,
      relicId: null,
      unlockedAchievements: [],
      unlockedTitles: [],
      reason: writeGate.reason ?? '当前存档处于只读状态。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return {
      ok: false,
      granted: false,
      alreadyOwned: false,
      relicId: null,
      unlockedAchievements: [],
      unlockedTitles: [],
      reason: '尚未启用第十二卷或尚未进入诡异高原。',
    };
  }
  const sqCfg = getV12C04SideQuestConfig(sourceQuestId);
  if (!sqCfg) {
    return {
      ok: false,
      granted: false,
      alreadyOwned: false,
      relicId: null,
      unlockedAchievements: [],
      unlockedTitles: [],
      reason: '非法的 CONTENT-04 支线任务 ID，拒绝收录遗物。',
    };
  }
  const relicCfg = VOLUME12_C04_RELIC_MAP[sqCfg.rewards.relicId];
  if (!relicCfg) {
    return {
      ok: false,
      granted: false,
      alreadyOwned: false,
      relicId: null,
      unlockedAchievements: [],
      unlockedTitles: [],
      reason: '未找到对应的核心遗物配置。',
    };
  }
  if (!isV12C04SourceLegallyCompleted(state, sqCfg.settlementSourceId)) {
    return {
      ok: false,
      granted: false,
      alreadyOwned: false,
      relicId: relicCfg.relicId,
      relicName: relicCfg.name,
      unlockedAchievements: [],
      unlockedTitles: [],
      reason: `支线【${sqCfg.title}】尚未合法完成并领奖，禁止收录遗物。`,
    };
  }

  const v12 = ensureVolume12State(state);
  if (!v12.c04Relics) v12.c04Relics = {};
  if (!v12.c04SettledSources) v12.c04SettledSources = {};

  const alreadyOwned = Boolean(v12.c04Relics[relicCfg.relicId]);
  if (!alreadyOwned) {
    v12.c04Relics[relicCfg.relicId] = {
      relicId: relicCfg.relicId,
      name: relicCfg.name,
      mapId: relicCfg.mapId,
      sourceQuestId: relicCfg.sourceQuestId,
      acquiredAt: effectiveNow,
    };
  }

  const existingSettled = v12.c04SettledSources[sqCfg.settlementSourceId];
  if (existingSettled) {
    existingSettled.relicSettled = true;
    existingSettled.pendingRelicId = null;
  } else {
    const ledger = VOLUME12_C04_REWARD_LEDGER_MAP[sqCfg.settlementSourceId];
    v12.c04SettledSources[sqCfg.settlementSourceId] = {
      settlementSourceId: sqCfg.settlementSourceId,
      settledAt: effectiveNow,
      copper: ledger?.copper ?? sqCfg.rewards.copper,
      category: 'side_quest',
      normalSettled: true,
      l2Settled: true,
      pendingL2Qty: 0,
      relicSettled: true,
      pendingRelicId: null,
    };
  }

  if (v12.c04SideQuests?.[sqCfg.questId]) {
    v12.c04SideQuests[sqCfg.questId].pendingRelicId = null;
  }

  const syncRes = syncV12C04CollectionAchievements(state, effectiveNow);
  return {
    ok: true,
    granted: !alreadyOwned,
    alreadyOwned,
    relicId: relicCfg.relicId,
    relicName: relicCfg.name,
    unlockedAchievements: syncRes.unlockedAchievements,
    unlockedTitles: syncRes.unlockedTitles,
    reason: alreadyOwned
      ? `遗物【${relicCfg.name}】已在核心图鉴收录，保持唯一记录不重复发放。`
      : `已收录核心遗物【${relicCfg.name}】！`,
  };
}

export interface V12C04SettlementResult {
  ok: boolean;
  reason: string;
  settlementSourceId?: string;
  copper?: number;
  grantedItems?: { itemId: string; qty: number }[];
  pendingL2Qty?: number;
  pendingRelicId?: string | null;
  record?: Volume12C04SettledSourceRecord;
}

export function tryTriggerV12C04RewardSettlement(
  state: GameState,
  sourceKey: string,
  options?: {
    commit?: boolean;
    payRewards?: boolean;
    markL2Settled?: boolean;
    markRelicSettled?: boolean;
    extraFlags?: readonly string[];
    now?: number;
  }
): V12C04SettlementResult {
  const entry = getV12C04RewardSourceSpec(sourceKey);
  if (!entry) {
    return { ok: false, reason: '非法的 CONTENT-04 奖励来源 ID，拒绝结算。' };
  }
  const implCActive = isV12C04StageActivatedInBuild('IMPL-C');
  if (!implCActive && entry.sourceCategory === 'collection_achievement') {
    return {
      ok: false,
      reason: `奖励来源【${entry.settlementSourceId}】属于 IMPL-C 收藏成就奖励，当前阶段禁止提前发放。`,
    };
  }
  const effectiveNow = Math.max(1, Math.floor(options?.now ?? getDeterministicStateNow(state)));
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '结算 CONTENT-04 奖励');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return { ok: false, reason: '尚未启用第十二卷或尚未进入诡异高原。' };
  }
  const achCfg =
    entry.sourceCategory === 'collection_achievement'
      ? getV12C04AchievementConfig(entry.sourceRef)
      : null;
  if (entry.sourceCategory === 'collection_achievement') {
    if (!achCfg) {
      return { ok: false, reason: '非法的收藏成就配置，拒绝结算。' };
    }
    const ownedRelics = getV12C04LegalCollectedRelicIds(state).length;
    if (ownedRelics < achCfg.requiredRelicCount) {
      return {
        ok: false,
        reason: `尚未合法集齐解锁成就【${achCfg.name}】所需的 ${achCfg.requiredRelicCount} 件核心遗物，拒绝发放成就奖励。`,
      };
    }
  }
  const existing = state.volume12.c04SettledSources?.[entry.settlementSourceId];
  if (existing && (existing.normalSettled ?? true)) {
    return {
      ok: false,
      reason: `奖励来源【${entry.settlementSourceId}】已完成单次结算，禁止重复领取。`,
    };
  }

  const ordinaryItems: { itemId: string; qty: number }[] = [];
  if (entry.l1Qty > 0) {
    ordinaryItems.push({ itemId: 'mat_v12_primordial_l1_fragment', qty: entry.l1Qty });
  }
  if (entry.pillId && entry.pillQty > 0) {
    ordinaryItems.push({ itemId: entry.pillId, qty: entry.pillQty });
  }
  if (entry.blackGoldQty > 0) {
    ordinaryItems.push({ itemId: 'mat_v12_core_black_gold', qty: entry.blackGoldQty });
  }

  const shouldPayRewards = options?.payRewards !== false;
  const grantL2Now = implCActive && shouldPayRewards;
  const itemsToGrant =
    grantL2Now && entry.l2Qty > 0
      ? [...ordinaryItems, { itemId: 'mat_v12_primordial_l2_sample', qty: entry.l2Qty }]
      : ordinaryItems;

  const l2SettledNow =
    entry.l2Qty === 0 ? true : grantL2Now ? true : Boolean(options?.markL2Settled);
  const pendingL2Qty = l2SettledNow ? 0 : entry.l2Qty;

  const sideQuestCfg =
    entry.sourceCategory === 'side_quest' ? getV12C04SideQuestConfig(entry.sourceRef) : null;
  const relicId = sideQuestCfg?.rewards.relicId ?? null;
  const relicSettledNow = !relicId ? true : Boolean(options?.markRelicSettled);
  const pendingRelicId = relicSettledNow ? null : relicId;

  if (!options?.commit) {
    return {
      ok: true,
      settlementSourceId: entry.settlementSourceId,
      reason: 'CONTENT-04 奖励来源校验通过（未写盘）。',
      copper: entry.copper,
      grantedItems: itemsToGrant,
      pendingL2Qty,
      pendingRelicId,
    };
  }

  if (shouldPayRewards && itemsToGrant.length > 0) {
    const draftInventory: InventoryItem[] = structuredClone(state.inventory);
    const draftCodexItems = [...state.codex.items];
    const draftState: GameState = {
      ...state,
      inventory: draftInventory,
      codex: { ...state.codex, items: draftCodexItems },
    };
    for (const it of itemsToGrant) {
      if (!addItemToInventory(draftState, it.itemId, it.qty)) {
        return {
          ok: false,
          reason: `背包发放物品【${it.itemId}】失败，已回滚本次结算并保留合法权益。`,
        };
      }
    }
    state.inventory = draftState.inventory;
    state.codex.items = draftState.codex.items;
  }

  const v12 = ensureVolume12State(state);
  if (!v12.c04SettledSources) v12.c04SettledSources = {};
  if (shouldPayRewards) {
    if (entry.copper > 0) {
      state.copper += entry.copper;
    }
    if (grantL2Now && entry.l2Qty > 0) {
      v12.primordialResearch.l2HighDensitySamples = getItemCount(
        state,
        'mat_v12_primordial_l2_sample'
      );
    }
    for (const fl of options?.extraFlags ?? []) {
      grantPlotFlag(state, fl);
    }
  }

  const rec: Volume12C04SettledSourceRecord = {
    settlementSourceId: entry.settlementSourceId,
    settledAt: effectiveNow,
    copper: entry.copper,
    category: entry.sourceCategory,
    normalSettled: true,
    l2Settled: l2SettledNow,
    pendingL2Qty,
    relicSettled: relicSettledNow,
    pendingRelicId,
  };
  v12.c04SettledSources[entry.settlementSourceId] = rec;

  if (achCfg) {
    if (!v12.c04CollectionAchievements) v12.c04CollectionAchievements = {};
    v12.c04CollectionAchievements[achCfg.achievementId] = {
      unlockedAt: effectiveNow,
      rewarded: true,
    };
    grantPlotFlag(state, `flag_v12_c04_${achCfg.achievementId}_rewarded`);
    syncV12C04CollectionTitles(state, effectiveNow);
  }

  return {
    ok: true,
    settlementSourceId: entry.settlementSourceId,
    reason:
      pendingL2Qty > 0 || pendingRelicId
        ? `已完成普通奖励结算（${pendingL2Qty > 0 ? `L2 样本×${pendingL2Qty} 待补领` : `遗物【${sideQuestCfg?.rewards.relicName ?? pendingRelicId}】待收录`}）。`
        : '已完成 CONTENT-04 单次正式奖励结算。',
    copper: entry.copper,
    grantedItems: itemsToGrant,
    pendingL2Qty,
    pendingRelicId,
    record: rec,
  };
}

export interface V12C04PendingL2Item {
  settlementSourceId: string;
  nodeId: string;
  title: string;
  displayIndex: string;
  mapId: string;
  qty: number;
}

export interface V12C04PendingRelicItem {
  settlementSourceId: string;
  questId: string;
  questTitle: string;
  relicId: string;
  relicName: string;
  mapId: string;
}

export function getV12C04PendingEntitlementsOverview(state: GameState): {
  pendingL2Sources: readonly Volume12C04SettledSourceRecord[];
  pendingL2Items: readonly V12C04PendingL2Item[];
  totalPendingL2Qty: number;
  pendingRelicSources: readonly Volume12C04SettledSourceRecord[];
  pendingRelicItems: readonly V12C04PendingRelicItem[];
  hasPendingClaims: boolean;
  claimStageActive: boolean;
} {
  const settledMap = state.volume12?.c04SettledSources ?? {};
  const relicsMap = state.volume12?.c04Relics ?? {};
  const pendingL2Sources: Volume12C04SettledSourceRecord[] = [];
  const pendingL2Items: V12C04PendingL2Item[] = [];
  const pendingRelicSources: Volume12C04SettledSourceRecord[] = [];
  const pendingRelicItems: V12C04PendingRelicItem[] = [];

  for (const row of VOLUME12_C04_REWARD_LEDGER) {
    const rec = settledMap[row.settlementSourceId];
    if (row.l2Qty > 0 && !rec?.l2Settled && isV12C04SourceLegallyCompleted(state, row.settlementSourceId)) {
      const nodeCfg = getV12C04NodeConfig(row.sourceRef);
      const record: Volume12C04SettledSourceRecord = rec ?? {
        settlementSourceId: row.settlementSourceId,
        settledAt: 0,
        copper: row.copper,
        category: row.sourceCategory,
        normalSettled: true,
        l2Settled: false,
        pendingL2Qty: row.l2Qty,
        relicSettled: true,
        pendingRelicId: null,
      };
      pendingL2Sources.push(record);
      pendingL2Items.push({
        settlementSourceId: row.settlementSourceId,
        nodeId: row.sourceRef,
        title: nodeCfg?.title ?? row.sourceRef,
        displayIndex: row.displayIndex,
        mapId: row.mapId,
        qty: row.l2Qty,
      });
    }
    if (
      row.sourceCategory === 'side_quest' &&
      row.relicId &&
      !relicsMap[row.relicId] &&
      isV12C04SourceLegallyCompleted(state, row.settlementSourceId)
    ) {
      const sqCfg = getV12C04SideQuestConfig(row.sourceRef);
      const relicCfg = VOLUME12_C04_RELIC_MAP[row.relicId];
      const record: Volume12C04SettledSourceRecord = rec ?? {
        settlementSourceId: row.settlementSourceId,
        settledAt: 0,
        copper: row.copper,
        category: row.sourceCategory,
        normalSettled: true,
        l2Settled: true,
        pendingL2Qty: 0,
        relicSettled: false,
        pendingRelicId: row.relicId,
      };
      pendingRelicSources.push(record);
      pendingRelicItems.push({
        settlementSourceId: row.settlementSourceId,
        questId: row.sourceRef,
        questTitle: sqCfg?.title ?? row.sourceRef,
        relicId: row.relicId,
        relicName: relicCfg?.name ?? sqCfg?.rewards.relicName ?? row.relicId,
        mapId: row.mapId,
      });
    }
  }

  const totalPendingL2Qty = pendingL2Items.reduce((sum, item) => sum + item.qty, 0);
  return {
    pendingL2Sources,
    pendingL2Items,
    totalPendingL2Qty,
    pendingRelicSources,
    pendingRelicItems,
    hasPendingClaims: pendingL2Items.length > 0 || pendingRelicItems.length > 0,
    claimStageActive: isV12C04StageActivatedInBuild('IMPL-C'),
  };
}

export interface ClaimPendingV12C04Result {
  ok: boolean;
  reason: string;
  l2Granted: number;
  settledL2SourceIds: string[];
  relicsGranted: string[];
  achievementsUnlocked: string[];
  achievementCopper: number;
  titlesUnlocked: string[];
}

export function claimPendingV12C04Rewards(
  state: GameState,
  now?: number,
  targetSourceId?: string
): ClaimPendingV12C04Result {
  if (!isV12C04StageActivatedInBuild('IMPL-C')) {
    return {
      ok: false,
      reason: 'CONTENT-04 延迟 L2 样本与收藏遗物权益尚未激活。',
      l2Granted: 0,
      settledL2SourceIds: [],
      relicsGranted: [],
      achievementsUnlocked: [],
      achievementCopper: 0,
      titlesUnlocked: [],
    };
  }
  const effectiveNow = Math.max(1, Math.floor(now ?? getDeterministicStateNow(state)));
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '补领 CONTENT-04 延迟奖励权益');
  if (!writeGate.allowed) {
    return {
      ok: false,
      reason: writeGate.reason ?? '当前存档处于只读状态。',
      l2Granted: 0,
      settledL2SourceIds: [],
      relicsGranted: [],
      achievementsUnlocked: [],
      achievementCopper: 0,
      titlesUnlocked: [],
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return {
      ok: false,
      reason: '尚未启用第十二卷或尚未进入诡异高原。',
      l2Granted: 0,
      settledL2SourceIds: [],
      relicsGranted: [],
      achievementsUnlocked: [],
      achievementCopper: 0,
      titlesUnlocked: [],
    };
  }

  let targetEntry: Volume12C04RewardLedgerEntry | null = null;
  if (targetSourceId !== undefined) {
    targetEntry = getV12C04RewardSourceSpec(targetSourceId);
    if (!targetEntry) {
      return {
        ok: false,
        reason: '非法的 CONTENT-04 延迟权益来源 ID。',
        l2Granted: 0,
        settledL2SourceIds: [],
        relicsGranted: [],
        achievementsUnlocked: [],
        achievementCopper: 0,
        titlesUnlocked: [],
      };
    }
    if (!isV12C04SourceLegallyCompleted(state, targetEntry.settlementSourceId)) {
      return {
        ok: false,
        reason: `来源【${targetEntry.settlementSourceId}】缺少合法完成凭证，禁止凭待领取字段直接发奖。`,
        l2Granted: 0,
        settledL2SourceIds: [],
        relicsGranted: [],
        achievementsUnlocked: [],
        achievementCopper: 0,
        titlesUnlocked: [],
      };
    }
  }

  const v12 = ensureVolume12State(state);
  if (!v12.c04SettledSources) v12.c04SettledSources = {};
  if (!v12.c04Relics) v12.c04Relics = {};

  const rowsToCheck = targetEntry ? [targetEntry] : VOLUME12_C04_REWARD_LEDGER;
  const eligibleL2Sources: Volume12C04RewardLedgerEntry[] = [];
  let totalL2Qty = 0;

  for (const row of rowsToCheck) {
    if (row.l2Qty <= 0) continue;
    const rec = v12.c04SettledSources[row.settlementSourceId];
    if (rec?.l2Settled) continue;
    if (!isV12C04SourceLegallyCompleted(state, row.settlementSourceId)) continue;
    eligibleL2Sources.push(row);
    totalL2Qty += row.l2Qty;
  }

  if (totalL2Qty > 0) {
    const draftInventory: InventoryItem[] = structuredClone(state.inventory);
    const draftCodexItems = [...state.codex.items];
    const draftState: GameState = {
      ...state,
      inventory: draftInventory,
      codex: { ...state.codex, items: draftCodexItems },
    };
    if (!addItemToInventory(draftState, 'mat_v12_primordial_l2_sample', totalL2Qty)) {
      return {
        ok: false,
        reason: '补发 L2 样本时背包写入失败，已原子回滚并保留全部待领取权益。',
        l2Granted: 0,
        settledL2SourceIds: [],
        relicsGranted: [],
        achievementsUnlocked: [],
        achievementCopper: 0,
        titlesUnlocked: [],
      };
    }
    state.inventory = draftState.inventory;
    state.codex.items = draftState.codex.items;
    v12.primordialResearch.l2HighDensitySamples = getItemCount(
      state,
      'mat_v12_primordial_l2_sample'
    );
  }

  const settledL2SourceIds: string[] = [];
  for (const row of eligibleL2Sources) {
    const existing = v12.c04SettledSources[row.settlementSourceId];
    v12.c04SettledSources[row.settlementSourceId] = {
      settlementSourceId: row.settlementSourceId,
      settledAt: existing?.settledAt ?? effectiveNow,
      copper: existing?.copper ?? row.copper,
      category: row.sourceCategory,
      normalSettled: existing?.normalSettled ?? true,
      l2Settled: true,
      pendingL2Qty: 0,
      relicSettled: existing?.relicSettled ?? !row.relicId,
      pendingRelicId: existing?.pendingRelicId ?? null,
    };
    settledL2SourceIds.push(row.settlementSourceId);
  }

  const achIdsBefore = new Set(
    Object.entries(v12.c04CollectionAchievements ?? {})
      .filter(([, rec]) => Boolean(rec?.rewarded))
      .map(([id]) => id)
  );
  const titlesBefore = new Set(state.combatBuild?.unlockedTitles ?? []);
  const copperBeforeAch = state.copper;

  const relicsGranted: string[] = [];
  for (const row of rowsToCheck) {
    if (row.sourceCategory !== 'side_quest' || !row.relicId) continue;
    if (v12.c04Relics[row.relicId]) {
      if (v12.c04SettledSources[row.settlementSourceId]) {
        v12.c04SettledSources[row.settlementSourceId].relicSettled = true;
        v12.c04SettledSources[row.settlementSourceId].pendingRelicId = null;
      }
      if (v12.c04SideQuests?.[row.sourceRef]) {
        v12.c04SideQuests[row.sourceRef].pendingRelicId = null;
      }
      continue;
    }
    if (!isV12C04SourceLegallyCompleted(state, row.settlementSourceId)) continue;
    const g = grantUniqueV12C04Relic(state, row.sourceRef, effectiveNow);
    if (g.granted && g.relicId) {
      relicsGranted.push(g.relicId);
    }
  }

  syncV12C04CollectionAchievements(state, effectiveNow);

  const achievementsUnlocked = Object.entries(v12.c04CollectionAchievements ?? {})
    .filter(([id, rec]) => Boolean(rec?.rewarded) && !achIdsBefore.has(id))
    .map(([id]) => id);
  const titlesUnlocked = (state.combatBuild?.unlockedTitles ?? []).filter(
    (name) => !titlesBefore.has(name)
  );
  const achievementCopper = Math.max(0, state.copper - copperBeforeAch);

  const nothingNew =
    totalL2Qty === 0 &&
    relicsGranted.length === 0 &&
    achievementsUnlocked.length === 0 &&
    titlesUnlocked.length === 0;

  return {
    ok: !nothingNew,
    l2Granted: totalL2Qty,
    settledL2SourceIds,
    relicsGranted,
    achievementsUnlocked,
    achievementCopper,
    titlesUnlocked,
    reason: nothingNew
      ? '暂无可补领的合法待结算权益（已全部幂等同步）。'
      : `已完成权益补领：L2 样本×${totalL2Qty}、核心遗物 ${relicsGranted.length} 件、收藏成就 ${achievementsUnlocked.length} 项、纪念称号 ${titlesUnlocked.length} 个。`,
  };
}

export function getV12C04CollectionOverview(state: GameState): {
  activationStage: 'IMPL-C';
  activatedInBuild: boolean;
  collectedRelicCount: number;
  totalRelicCount: number;
  relics: readonly (Volume12C04RelicConfig & {
    collected: boolean;
    pendingClaim: boolean;
    legallyCompleted: boolean;
  })[];
  achievements: readonly (Volume12C04AchievementConfig & {
    unlocked: boolean;
    rewarded: boolean;
    settled: boolean;
  })[];
  titles: readonly (Volume12C04TitleConfig & {
    unlocked: boolean;
    equipped: boolean;
  })[];
} {
  const relicsMap = state.volume12?.c04Relics ?? {};
  const achMap = state.volume12?.c04CollectionAchievements ?? {};
  const settledMap = state.volume12?.c04SettledSources ?? {};
  const unlockedTitles = new Set(state.combatBuild?.unlockedTitles ?? []);
  const activeTitle = state.combatBuild?.activeTitle ?? '';
  const relics = VOLUME12_C04_RELICS.map((r) => {
    const collected = Boolean(relicsMap[r.relicId]);
    const legallyCompleted = isV12C04SourceLegallyCompleted(state, r.sourceQuestId);
    return {
      ...r,
      collected,
      pendingClaim: !collected && legallyCompleted,
      legallyCompleted,
    };
  });
  const achievements = VOLUME12_C04_ACHIEVEMENTS.map((a) => ({
    ...a,
    unlocked: Boolean(achMap[a.achievementId]),
    rewarded: Boolean(achMap[a.achievementId]?.rewarded),
    settled: Boolean(settledMap[a.settlementSourceId]?.normalSettled),
  }));
  const titles = VOLUME12_C04_TITLES.map((t) => ({
    ...t,
    unlocked: unlockedTitles.has(t.name),
    equipped: activeTitle === t.name,
  }));
  return {
    activationStage: 'IMPL-C',
    activatedInBuild: isV12C04StageActivatedInBuild('IMPL-C'),
    collectedRelicCount: relics.filter((r) => r.collected).length,
    totalRelicCount: relics.length,
    relics,
    achievements,
    titles,
  };
}

// =========================================================================
// E4. Combat Mechanism Metadata Readers (Registered in IMPL-A, Active in IMPL-B)
// =========================================================================

export type Volume12C04BossMechReadResult =
  | { kind: 'ten_palace'; config: Volume12C04TenPalaceMechConfig; activeInBuild: boolean }
  | { kind: 'core_boss'; config: Volume12C04CoreBossMechConfig; activeInBuild: boolean };

export function getV12C04BossMechanismConfig(
  monsterId: string
): Volume12C04BossMechReadResult | null {
  if (typeof monsterId !== 'string' || !monsterId) return null;
  if (Object.prototype.hasOwnProperty.call(VOLUME12_C04_TEN_PALACE_MECH_MAP, monsterId)) {
    return {
      kind: 'ten_palace',
      config: VOLUME12_C04_TEN_PALACE_MECH_MAP[monsterId],
      activeInBuild: isV12C04BossActivatedInBuild(monsterId),
    };
  }
  if (Object.prototype.hasOwnProperty.call(VOLUME12_C04_CORE_BOSS_MECH_MAP, monsterId)) {
    return {
      kind: 'core_boss',
      config: VOLUME12_C04_CORE_BOSS_MECH_MAP[monsterId],
      activeInBuild: isV12C04BossActivatedInBuild(monsterId),
    };
  }
  return null;
}

// =========================================================================
// IMPL-A Runtime Exploration Nodes & Puzzles (76 New Nodes + 10 Puzzles)
// =========================================================================

function buildRuntimeNodeDef(n: Volume12C04NodeConfig): ExplorationNodeDefinition {
  const he = n.nodeType === 'hidden' ? getV12C04HiddenEventByNodeId(n.nodeId) : null;
  const rep = n.nodeType === 'repeat' ? getV12C04RepeatNodeConfig(n.nodeId) : null;
  const implCActive = isV12C04StageActivatedInBuild('IMPL-C');

  const allFlags = Array.from(
    new Set([
      ...n.oneTimeRewards.plotFlags,
      ...(he ? he.rewards.plotFlags : []),
      ...(rep ? rep.firstClearRewards.plotFlags : []),
    ])
  );

  const rewardItems = (
    implCActive
      ? n.oneTimeRewards.items
      : n.oneTimeRewards.items.filter((it) => it.itemId !== 'mat_v12_primordial_l2_sample')
  ).map((it) => ({ itemId: it.itemId, count: it.qty }));

  const repeatRewards: ExplorationNodeDefinition['repeatRewards'] = rep
    ? {
        copper: rep.subsequentRepeatRewards.copper,
        items: rep.subsequentRepeatRewards.items
          .filter((it) => it.itemId !== 'mat_v12_primordial_l2_sample')
          .map((it) => ({ itemId: it.itemId, count: it.count })),
      }
    : undefined;

  let requiredKills: ExplorationNodeDefinition['requiredKills'];
  let requiredDefeatedBossId: string | undefined;
  for (const bId of n.requiredBosses) {
    const monCfg = getV12C04MonsterConfig(bId);
    if (monCfg && monCfg.tier !== 'boss') {
      requiredKills = { monsterId: bId, count: 1 };
    } else {
      requiredDefeatedBossId = bId;
    }
  }

  return {
    id: n.nodeId,
    mapId: n.mapId,
    title: n.title,
    category: n.nodeType === 'repeat' ? 'repeatable' : n.nodeType,
    actionType: 'timed_observation',
    requireOnMap: true,
    requireMapABComplete: false,
    summary:
      n.nodeType === 'hidden' && he
        ? `隐藏事件（${he.category}）· ${n.displayIndex}`
        : `${n.displayIndex} · ${n.isKeyLandmark ? '关键探索' : n.nodeType === 'side' ? '支线节点' : n.nodeType === 'repeat' ? '可重复探索' : '主线探索'}`,
    narrative: he?.narrative || n.narrative,
    requiredAuthority: n.requiredAuthority,
    requiredNodes: [...n.requiredNodes],
    requiredFlags: [...n.requiredFlags],
    ...(requiredKills ? { requiredKills } : {}),
    ...(requiredDefeatedBossId ? { requiredDefeatedBossId } : {}),
    puzzleId: n.hostedPuzzleId ?? undefined,
    observationDurationSec: n.durationSec,
    repeatable: n.nodeType === 'repeat',
    cooldownSec: n.cooldownSec > 0 ? n.cooldownSec : undefined,
    repeatRewards,
    rewards: {
      copper: n.oneTimeRewards.copper,
      items: rewardItems,
      plotFlags: allFlags,
    },
    skipV12StatSnapshotBonus: true,
    modId: 'perfect_zhetian',
  };
}

export const VOLUME12_C04_RUNTIME_NEW_NODES: readonly ExplorationNodeDefinition[] = Object.freeze(
  VOLUME12_C04_NODES.filter((n) => !n.isLegacyPreserved).map(buildRuntimeNodeDef)
);

export const VOLUME12_C04_RUNTIME_NEW_NODE_MAP: Readonly<Record<string, ExplorationNodeDefinition>> =
  Object.fromEntries(VOLUME12_C04_RUNTIME_NEW_NODES.map((n) => [n.id, n]));

export function getV12C04RuntimeNodeDef(nodeId: string): ExplorationNodeDefinition | null {
  if (typeof nodeId !== 'string' || !nodeId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_RUNTIME_NEW_NODE_MAP, nodeId)
    ? VOLUME12_C04_RUNTIME_NEW_NODE_MAP[nodeId]
    : null;
}

export function getV12C04MapRuntimeNewNodeDefs(mapId: string): readonly ExplorationNodeDefinition[] {
  return VOLUME12_C04_RUNTIME_NEW_NODES.filter((n) => n.mapId === mapId);
}

function buildRuntimePuzzleDef(p: Volume12C04PuzzleConfig): PuzzleDefinition {
  const hostNode = getV12C04NodeConfig(p.hostNodeId);
  const category = hostNode?.nodeType === 'side' ? 'side' : 'main';
  const clueNotes = p.stages.map(
    (s, idx) => `第${idx + 1}阶段线索：${s.evidenceHint}（${s.evidenceNodeId}）`
  );
  const hint1 = `请依据前置节点【${p.requiredDisplayIndex}】及各阶段对应探索证据推演作答。`;
  const hint2 = p.stages.map((s, idx) => `阶段${idx + 1}：${s.evidenceHint}`).join('；');
  const hint3 = p.stages
    .map((s, idx) => `阶段${idx + 1}正解提示：选 ${s.answerOptionId}`)
    .join(' · ');

  let rewards: PuzzleDefinition['rewards'];
  if (p.rewardMode === 'independent' && p.settlementSourceId) {
    const ledger = VOLUME12_C04_REWARD_LEDGER_MAP[p.settlementSourceId];
    const items: { itemId: string; count: number }[] = [];
    if (ledger && ledger.l1Qty > 0) {
      items.push({ itemId: 'mat_v12_primordial_l1_fragment', count: ledger.l1Qty });
    }
    if (ledger && ledger.pillId && ledger.pillQty > 0) {
      items.push({ itemId: ledger.pillId, count: ledger.pillQty });
    }
    if (ledger && ledger.blackGoldQty > 0) {
      items.push({ itemId: 'mat_v12_core_black_gold', count: ledger.blackGoldQty });
    }
    rewards = {
      copper: ledger?.copper ?? 0,
      items,
      plotFlags: [p.completionFlag, ...(p.grantsPrep ?? [])],
    };
  } else {
    rewards = {
      copper: 0,
      items: [],
      plotFlags: [p.completionFlag, ...(p.grantsPrep ?? [])],
    };
  }

  return {
    id: p.puzzleId,
    title: `${p.key} · ${p.title}`,
    mapId: p.mapId,
    nodeId: p.hostNodeId,
    type: 'array',
    category,
    description: p.preservesLegacyHostReward
      ? `宿主节点【${p.hostDisplayIndex}】保留原权威奖励；本机关可独立补完破解并记录战前准备。`
      : p.rewardMode === 'independent'
        ? `独立结算机关（宿主节点【${p.hostDisplayIndex}】另计独立探索奖励）。`
        : `完成全阶段机关后可完成宿主节点【${p.hostDisplayIndex}】并结算一次性奖励。`,
    clueNotes,
    hints: [hint1, hint2, hint3],
    stages: p.stages.map((s, idx) => ({
      id: s.stageId,
      title: `${p.key} 第 ${idx + 1}/${p.stages.length} 阶段`,
      prompt: s.prompt,
      mode: 'select' as const,
      options: s.options.map((opt) => ({
        id: opt.optionId,
        label: opt.text,
      })),
      solution: [s.answerOptionId],
      stageFlag: `${p.puzzleId}_stage_${idx + 1}`,
      wrongFeedback: s.wrongFeedback,
      successFeedback: s.correctFeedback,
      evidenceNote: s.evidenceHint,
    })),
    rewards,
    modId: 'perfect_zhetian',
  };
}

export const VOLUME12_C04_RUNTIME_PUZZLES: readonly PuzzleDefinition[] = Object.freeze(
  VOLUME12_C04_PUZZLES.map(buildRuntimePuzzleDef)
);

export const VOLUME12_C04_RUNTIME_PUZZLE_MAP: Readonly<Record<string, PuzzleDefinition>> =
  Object.fromEntries(VOLUME12_C04_RUNTIME_PUZZLES.map((p) => [p.id, p]));

export function getV12C04RuntimePuzzleDef(puzzleId: string): PuzzleDefinition | null {
  if (typeof puzzleId !== 'string' || !puzzleId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_RUNTIME_PUZZLE_MAP, puzzleId)
    ? VOLUME12_C04_RUNTIME_PUZZLE_MAP[puzzleId]
    : null;
}

export function getV12C04MapRuntimePuzzleDefs(mapId: string): readonly PuzzleDefinition[] {
  return VOLUME12_C04_RUNTIME_PUZZLES.filter((p) => p.mapId === mapId);
}

export const VOLUME12_C04_RUNTIME_SIDE_QUEST_MAP: Readonly<Record<string, QuestDefinition>> =
  Object.fromEntries(VOLUME12_C04_RUNTIME_SIDE_QUESTS.map((q) => [q.id, q]));

export function getV12C04RuntimeSideQuestDef(questId: string): QuestDefinition | null {
  if (typeof questId !== 'string' || !questId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C04_RUNTIME_SIDE_QUEST_MAP, questId)
    ? VOLUME12_C04_RUNTIME_SIDE_QUEST_MAP[questId]
    : null;
}

// =========================================================================
// Main Quest Extended Objective Progress Snapshot (6 Existing Main Quests + Explicit 4 Authority Nodes)
// =========================================================================

export interface V12C04MainQuestObjectiveProgress {
  kind: 'original' | 'appended';
  type: 'explore' | 'kill' | 'boss';
  targetId: string;
  targetName: string;
  required: number;
  current: number;
  done: boolean;
  explicitAuthorityTracking: boolean;
}

export interface V12C04MainQuestProgressSnapshot {
  questId: string;
  chapterTitle: string;
  questStatus: 'unaccepted' | 'active' | 'completed' | 'claimed';
  legacyCompletedCount: number;
  legacyTotalCount: number;
  appendedCompletedCount: number;
  appendedTotalCount: number;
  totalCompletedCount: number;
  totalObjectiveCount: number;
  implicitAuthorityTrackedCount: number;
  implicitAuthorityCompletedCount: number;
  objectives: V12C04MainQuestObjectiveProgress[];
}

export function getV12C04MainQuestProgressSnapshot(
  state: GameState,
  questId: string
): V12C04MainQuestProgressSnapshot | null {
  const cfg = getV12C04MainQuestConfig(questId);
  if (!cfg) return null;
  const qEntry = state.quests?.[questId];
  const questStatus: V12C04MainQuestProgressSnapshot['questStatus'] =
    qEntry?.status === 'claimed'
      ? 'claimed'
      : qEntry?.status === 'completed'
        ? 'completed'
        : qEntry?.status === 'active'
          ? 'active'
          : 'unaccepted';

  const completedNodes = new Set<string>([
    ...(state.exploration?.completedNodes ?? []),
    ...(state.volume12?.c04CompletedNodes ?? []),
  ]);
  const defeatedBosses = new Set(state.defeatedBosses ?? []);

  const evalObj = (
    kind: 'original' | 'appended',
    obj: Volume12C04MainQuestConfig['originalObjectives'][number],
    idx: number
  ): V12C04MainQuestObjectiveProgress => {
    let cur = 0;
    if (kind === 'original' && questStatus === 'claimed') {
      cur = obj.required;
    } else if (kind === 'original' && qEntry && typeof qEntry.progress[idx] === 'number') {
      cur = Math.min(obj.required, Math.max(0, qEntry.progress[idx]));
    } else if (obj.type === 'explore') {
      cur = completedNodes.has(obj.targetId) ? obj.required : 0;
    } else if (obj.type === 'boss') {
      cur = defeatedBosses.has(obj.targetId) ? 1 : 0;
    } else if (obj.type === 'kill') {
      const kills = Math.max(
        state.codex?.monsters?.[obj.targetId] ?? 0,
        defeatedBosses.has(obj.targetId) ? 1 : 0
      );
      cur = Math.min(obj.required, Math.max(0, kills));
    }
    return {
      kind,
      type: obj.type,
      targetId: obj.targetId,
      targetName: obj.targetName,
      required: obj.required,
      current: cur,
      done: cur >= obj.required,
      explicitAuthorityTracking: Boolean(obj.explicitAuthorityTracking),
    };
  };

  const orig = cfg.originalObjectives.map((o, i) => evalObj('original', o, i));
  const appended = cfg.appendedObjectives.map((o, i) => evalObj('appended', o, i));
  const objectives = [...orig, ...appended];
  const legacyCompletedCount = orig.filter((o) => o.done).length;
  const appendedCompletedCount = appended.filter((o) => o.done).length;
  const explicitList = appended.filter((o) => o.explicitAuthorityTracking);

  return {
    questId: cfg.questId,
    chapterTitle: cfg.chapterTitle,
    questStatus,
    legacyCompletedCount,
    legacyTotalCount: orig.length,
    appendedCompletedCount,
    appendedTotalCount: appended.length,
    totalCompletedCount: legacyCompletedCount + appendedCompletedCount,
    totalObjectiveCount: objectives.length,
    implicitAuthorityTrackedCount: explicitList.length,
    implicitAuthorityCompletedCount: explicitList.filter((o) => o.done).length,
    objectives,
  };
}
