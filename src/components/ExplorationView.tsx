import React, { useEffect, useMemo, useState } from 'react';
import {
  EXPLORATION_PUZZLES,
  getMapExplorationNodes,
  VOLUME1_MAP_CHAIN,
  VOLUME2_MAP_CHAIN,
  VOLUME3_EIGHT_REGIONS_CHAIN,
  VOLUME4_PROVINCE_CHAIN,
  VOLUME4_XIANGU_RUINS_CHAIN,
  VOLUME5_ALL_MAP_CHAIN,
  VOLUME5_BORDERLAND_CHAIN,
  VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID,
  VOLUME6_MAP_CHAIN,
  VOLUME7_MAP_CHAIN,
  VOLUME8_ALL_MAP_CHAIN,
  VOLUME8_BURIAL_MAP_CHAIN,
  VOLUME8_IMMORTAL_MAP_CHAIN,
  VOLUME8_LONGEVITY_ROAD_MAP_ID,
  VOLUME9_MAP_CHAIN,
  VOLUME10_ALL_MAP_CHAIN,
  VOLUME11_ALL_MAP_CHAIN,
  VOLUME11_MAIN_MAP_CHAIN,
  VOLUME12_ALL_MAP_IDS,
} from '../game/data/explorationData';
import { isOriginalImperialCityDiscovered } from '../game/systems/nineHeavensSystem';
import { formatCompactCn } from '../game/format';
import { MAPS, MONSTERS, NPCS } from '../game/data/maps';
import { XI_M17_MAP_ID } from '../game/data/aboveHeavensSystemsData';
import { getRealmByIndex } from '../game/data/realms';
import { TEN_FIEND_LIST, TEN_FIENDS } from '../game/data/tenFiendsData';
import { KUNPENG_AGILITY_TRIAL_WAVES } from '../game/data/volume2Data';
import {
  ensureExplorationState,
  formatCountdownMmSs,
  formatObservationDuration,
  getEffectiveMapExplorationNodes,
  getMapExplorationStatus,
  getPuzzleProgress,
  getRepeatableNodeStatus,
  InvestigateNodeResult,
  isHiddenNodeRevealed,
  isNodePrereqMet,
  PlotFlagDestination,
  resolveExplorationPuzzle,
  resolveNodeFirstPrereqDestination,
} from '../game/systems/explorationSystem';
import {
  VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS,
  VOLUME12_C03_NODE_MAP,
  VOLUME12_C03_PUZZLE_MAP,
  getV12C03ChapterMetaByMapId,
  getV12C03PendingEntitlementsOverview,
  isV12C03StageActivatedInBuild,
} from '../game/systems/volume12Content03System';
import { VOLUME12_C03_SIDE_QUESTS } from '../game/data/volume12Content03Data';
import {
  VOLUME12_C04_NODE_MAP,
  VOLUME12_C04_PUZZLE_MAP,
  VOLUME12_C04_PUZZLES,
  VOLUME12_C04_SIDE_QUESTS,
  getV12C04ChapterMetaByMapId,
  getV12C04PendingEntitlementsOverview,
  getV12C04PuzzleState,
  isV12C04StageActivatedInBuild,
} from '../game/systems/volume12Content04System';
import { getItemCount } from '../game/systems/inventorySystem';
import { getDisplayItem, getDisplayMap, getDisplayMonster } from '../game/systems/modSystem';
import {
  checkKunpengNextStage,
  ensureTenFiendsState,
  getKunpengActiveBonuses,
} from '../game/systems/tenFiendsSystem';
import { getRegionalDiminishingMultiplier } from '../game/systems/virtualGodRealmSystem';
import {
  ExplorationActionType,
  ExplorationCategory,
  GameState,
  MapExplorationStatusCode,
  MapZoneType,
  PuzzleDefinition,
  SkillId,
} from '../game/types';

export type ExplorationSubTab =
  | 'vol1'
  | 'vol2'
  | 'vol3'
  | 'vol4'
  | 'xiangu'
  | 'vol5'
  | 'vol6'
  | 'vol7'
  | 'vol8_immortal'
  | 'vol8_burial'
  | 'vol9'
  | 'vol10'
  | 'vol11'
  | 'vol12'
  | 'ten_fiends'
  | 'journal';

import { soulRiverQuests } from '../game/data/soulRiverData';
import { tombCryptQuests } from '../game/data/tombCryptData';
import { fourPolesQuests } from '../game/data/fourPolesData';
import { canAcceptQuest } from '../game/systems/questSystem';

interface ExplorationViewProps {
  onAcceptQuest?: (id: string) => void;
  onClaimQuest?: (id: string) => void;
  onClaimC03Pending?: () => void;
  onClaimC04Pending?: (sourceId?: string) => void;
  onCancelSurvey?: () => void;
  state: GameState;
  initialMapId?: string;
  initialSubTab?: ExplorationSubTab;
  onInvestigateNode: (nodeId: string, reply?: string) => InvestigateNodeResult;
  onStartTimedExploration: (nodeId: string) => { ok: boolean; message: string };
  onSubmitPuzzle: (
    puzzleId: string,
    selectedIds: string[]
  ) => { ok: boolean; solved: boolean; stageAdvanced: boolean; perfectClear: boolean; message: string };
  onRevealPuzzleHint: (
    puzzleId: string,
    tier: 1 | 2 | 3
  ) => { ok: boolean; hintText?: string; message: string };
  onSecretRealmEncounter: (
    mapId: string
  ) => { ok: boolean; title: string; message: string; progress: number; cooldownRemainingSec?: number };
  onStartAgilityTrial: () => { ok: boolean; message: string };
  onSubmitAgilityWave: (
    optionId: string
  ) => { ok: boolean; cleared: boolean; failed: boolean; message: string };
  onAdvanceKunpengStage: () => { ok: boolean; message: string };
  onNavigateToCombat: (mapId: string, monsterId?: string) => void;
  onNavigateToMap: (mapId: string, npcId?: string) => void;
  onNavigateToSkill: (skillId: SkillId) => void;
  onNavigateToChronicle?: (subTab?: 'codex' | 'eras' | 'clues') => void;
  onNavigateToQuests?: () => void;
  onNavigateToAboveHeavens?: () => void;
  onNavigateToVolume12?: () => void;
}

const ACTION_TYPE_LABELS: Record<ExplorationActionType, string> = {
  npc_dialogue: 'NPC实地对话',
  npc_item_ritual: '特殊道具剧情',
  sparring_combat: '十倍极难切磋',
  gather_handin: '采集与交付',
  timed_observation: '限时静心观摩',
  puzzle_trial: '古迹公平解谜',
  combat_clear: '区域讨伐历练',
  repeatable_patrol: '巡查讨伐·冷却',
};

const ZONE_LABELS: Record<MapZoneType, string> = {
  safe: '安全休整区',
  adventure: '探索冒险区',
  secret_realm: '限时/独立秘境',
  historical_trial: '古史高阶试炼区',
  forbidden_zone: '荒古生命禁区',
  restricted_reference: '受限参照区域',
};

const PUZZLE_TYPE_LABELS: Record<PuzzleDefinition['type'], string> = {
  stele: '碑文铭文解谜',
  array: '古阵五行解谜',
  mechanism: '机关序列解谜',
  combine: '线索道具组合',
  environment: '环境感应共鸣',
  multistage: '多阶段古禁解谜',
};

const CATEGORY_META: {
  id: ExplorationCategory;
  badge: string;
  label: string;
  note: string;
  borderClass: string;
  badgeClass: string;
}[] = [
  {
    id: 'main',
    badge: 'A 类 · 主线必需',
    label: '主线核心探索',
    note: '推进至下一区域与第一卷剧情的必需节点',
    borderClass: 'border-[#C9A96E]/35',
    badgeClass: 'text-[#E2C896] bg-[#C9A96E]/15',
  },
  {
    id: 'side',
    badge: 'B 类 · 支线可选',
    label: '支线见闻与补给',
    note: '提供额外修为、线索与补给，跳过绝不卡主线',
    borderClass: 'border-[#4C9A7A]/30',
    badgeClass: 'text-[#7EC8A7] bg-[#4C9A7A]/15',
  },
  {
    id: 'hidden',
    badge: 'C 类 · 隐藏机缘',
    label: '隐藏遗迹与彩蛋',
    note: '探索深处方可见到的隐藏古史碎片与稀有机缘',
    borderClass: 'border-[#9E7AC4]/35',
    badgeClass: 'text-[#C8A6F0] bg-[#9E7AC4]/15',
  },
  {
    id: 'repeatable',
    badge: 'D 类 · 可重复',
    label: '可重复奇遇与补给',
    note: '可多次探查以稳步获取稀缺材料与修为',
    borderClass: 'border-[#5B8FD6]/30',
    badgeClass: 'text-[#8AB8F5] bg-[#5B8FD6]/15',
  },
];

function getStatusBadgeStyle(code: MapExplorationStatusCode): string {
  switch (code) {
    case 'fully_explored':
      return 'text-[#7EC8A7] bg-[#4C9A7A]/18 border-[#4C9A7A]/40';
    case 'main_completed':
      return 'text-[#E2C896] bg-[#C9A96E]/18 border-[#C9A96E]/40';
    case 'hidden_pending':
      return 'text-[#C8A6F0] bg-[#9E7AC4]/18 border-[#9E7AC4]/40';
    case 'missing_clues':
    case 'missing_events':
    case 'exploring':
      return 'text-[#E8B86B] bg-[#C9A96E]/10 border-[#C9A96E]/25';
    case 'discovered':
      return 'text-[#BDB5A5] bg-[#202632] border-[#E8E2D5]/12';
    default:
      return 'text-[#6E685D] bg-[#13161D] border-[#E8E2D5]/6';
  }
}

export const ExplorationView: React.FC<ExplorationViewProps> = ({
  state,
  initialMapId,
  initialSubTab,
  onInvestigateNode, onAcceptQuest, onClaimQuest, onClaimC03Pending, onClaimC04Pending, onCancelSurvey,
  onStartTimedExploration,
  onSubmitPuzzle,
  onRevealPuzzleHint,
  onSecretRealmEncounter,
  onStartAgilityTrial,
  onSubmitAgilityWave,
  onAdvanceKunpengStage,
  onNavigateToCombat,
  onNavigateToMap,
  onNavigateToSkill,
  onNavigateToChronicle,
  onNavigateToQuests,
  onNavigateToAboveHeavens,
  onNavigateToVolume12,
}) => {
  const exp = ensureExplorationState(state);
  const tenFiends = ensureTenFiendsState(state);
  const nowMs = Date.now();
  const startsInVol12 = Boolean(initialMapId && VOLUME12_ALL_MAP_IDS.includes(initialMapId));
  const startsInVol11 = Boolean(initialMapId && VOLUME11_ALL_MAP_CHAIN.includes(initialMapId));
  const startsInVol10 = Boolean(initialMapId && VOLUME10_ALL_MAP_CHAIN.includes(initialMapId));
  const startsInVol9 = Boolean(initialMapId && VOLUME9_MAP_CHAIN.includes(initialMapId));
  const startsInVol8Burial = Boolean(
    initialMapId && VOLUME8_BURIAL_MAP_CHAIN.includes(initialMapId)
  );
  const startsInVol8Immortal = Boolean(
    initialMapId &&
      (VOLUME8_IMMORTAL_MAP_CHAIN.includes(initialMapId) ||
        initialMapId === VOLUME8_LONGEVITY_ROAD_MAP_ID)
  );
  const startsInVol7 = Boolean(initialMapId && VOLUME7_MAP_CHAIN.includes(initialMapId));
  const startsInVol6 = Boolean(initialMapId && VOLUME6_MAP_CHAIN.includes(initialMapId));
  const startsInVol5 = Boolean(initialMapId && VOLUME5_ALL_MAP_CHAIN.includes(initialMapId));
  const startsInXiangu = Boolean(
    initialMapId && VOLUME4_XIANGU_RUINS_CHAIN.includes(initialMapId)
  );
  const startsInVol4 = Boolean(
    initialMapId && VOLUME4_PROVINCE_CHAIN.includes(initialMapId)
  );
  const startsInVol3 = Boolean(
    initialMapId && VOLUME3_EIGHT_REGIONS_CHAIN.includes(initialMapId)
  );
  const startsInVol2 = Boolean(initialMapId && VOLUME2_MAP_CHAIN.includes(initialMapId));
  const startsInVol1 = Boolean(initialMapId && VOLUME1_MAP_CHAIN.includes(initialMapId));
  const [subTab, setSubTab] = useState<ExplorationSubTab>(
    startsInVol12
      ? 'vol12'
      : startsInVol11
      ? 'vol11'
      : startsInVol10
        ? 'vol10'
      : startsInVol9
        ? 'vol9'
        : startsInVol8Burial
          ? 'vol8_burial'
          : startsInVol8Immortal
            ? 'vol8_immortal'
            : startsInVol7
              ? 'vol7'
              : startsInVol6
                ? 'vol6'
                : startsInVol5
                  ? 'vol5'
                  : startsInXiangu
                    ? 'xiangu'
                    : startsInVol4
                      ? 'vol4'
                      : startsInVol3
                        ? 'vol3'
                        : startsInVol2
                          ? 'vol2'
                          : startsInVol1
                            ? 'vol1'
                            : (initialSubTab ?? 'vol1')
  );
  const [selectedMapId, setSelectedMapId] = useState<string>(
    initialMapId &&
      (VOLUME1_MAP_CHAIN.includes(initialMapId) ||
        VOLUME2_MAP_CHAIN.includes(initialMapId) ||
        VOLUME3_EIGHT_REGIONS_CHAIN.includes(initialMapId) ||
        VOLUME4_PROVINCE_CHAIN.includes(initialMapId) ||
        VOLUME4_XIANGU_RUINS_CHAIN.includes(initialMapId) ||
        VOLUME5_ALL_MAP_CHAIN.includes(initialMapId) ||
        VOLUME6_MAP_CHAIN.includes(initialMapId) ||
        VOLUME7_MAP_CHAIN.includes(initialMapId) ||
        VOLUME8_ALL_MAP_CHAIN.includes(initialMapId) ||
        VOLUME9_MAP_CHAIN.includes(initialMapId) ||
        VOLUME10_ALL_MAP_CHAIN.includes(initialMapId) ||
        VOLUME11_MAIN_MAP_CHAIN.includes(initialMapId) ||
        VOLUME12_ALL_MAP_IDS.includes(initialMapId))
      ? initialMapId
      : startsInVol12
        ? VOLUME12_ALL_MAP_IDS[0]
        : startsInVol11
        ? VOLUME11_MAIN_MAP_CHAIN[0]
        : VOLUME1_MAP_CHAIN[0]
  );
  const [activePuzzleId, setActivePuzzleId] = useState<string | null>(null);
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!initialMapId) return;
    if (VOLUME12_ALL_MAP_IDS.includes(initialMapId)) {
      setSubTab('vol12');
      setSelectedMapId(initialMapId);
    } else if (VOLUME11_ALL_MAP_CHAIN.includes(initialMapId)) {
      setSubTab('vol11');
      setSelectedMapId(
        VOLUME11_MAIN_MAP_CHAIN.includes(initialMapId)
          ? initialMapId
          : VOLUME11_MAIN_MAP_CHAIN[0]
      );
    } else if (VOLUME10_ALL_MAP_CHAIN.includes(initialMapId)) {
      setSubTab('vol10');
      setSelectedMapId(initialMapId);
    } else if (VOLUME9_MAP_CHAIN.includes(initialMapId)) {
      setSubTab('vol9');
      setSelectedMapId(initialMapId);
    } else if (VOLUME8_BURIAL_MAP_CHAIN.includes(initialMapId)) {
      setSubTab('vol8_burial');
      setSelectedMapId(initialMapId);
    } else if (VOLUME8_ALL_MAP_CHAIN.includes(initialMapId)) {
      setSubTab('vol8_immortal');
      setSelectedMapId(initialMapId);
    } else if (VOLUME7_MAP_CHAIN.includes(initialMapId)) {
      setSubTab('vol7');
      setSelectedMapId(initialMapId);
    } else if (VOLUME6_MAP_CHAIN.includes(initialMapId)) {
      setSubTab('vol6');
      setSelectedMapId(initialMapId);
    } else if (VOLUME5_ALL_MAP_CHAIN.includes(initialMapId)) {
      setSubTab('vol5');
      setSelectedMapId(initialMapId);
    } else if (VOLUME4_XIANGU_RUINS_CHAIN.includes(initialMapId)) {
      setSubTab('xiangu');
      setSelectedMapId(initialMapId);
    } else if (VOLUME4_PROVINCE_CHAIN.includes(initialMapId)) {
      setSubTab('vol4');
      setSelectedMapId(initialMapId);
    } else if (VOLUME3_EIGHT_REGIONS_CHAIN.includes(initialMapId)) {
      setSubTab('vol3');
      setSelectedMapId(initialMapId);
    } else if (VOLUME2_MAP_CHAIN.includes(initialMapId)) {
      setSubTab('vol2');
      setSelectedMapId(initialMapId);
    } else if (VOLUME1_MAP_CHAIN.includes(initialMapId)) {
      setSubTab('vol1');
      setSelectedMapId(initialMapId);
    }
    setActivePuzzleId(null);
    setSelectedOptionIds([]);
  }, [initialMapId]);

  const visibleVol5Chain = isOriginalImperialCityDiscovered(state)
    ? [...VOLUME5_BORDERLAND_CHAIN, VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID]
    : VOLUME5_BORDERLAND_CHAIN;

  const visibleVol8ImmortalChain =
    state.immortalDomain?.longevityRoadUnlocked ||
    state.unlockedMaps.includes(VOLUME8_LONGEVITY_ROAD_MAP_ID)
      ? [...VOLUME8_IMMORTAL_MAP_CHAIN, VOLUME8_LONGEVITY_ROAD_MAP_ID]
      : VOLUME8_IMMORTAL_MAP_CHAIN;

  const activeChain =
    subTab === 'vol12'
      ? VOLUME12_ALL_MAP_IDS
      : subTab === 'vol11'
      ? VOLUME11_MAIN_MAP_CHAIN
      : subTab === 'vol10'
        ? VOLUME10_ALL_MAP_CHAIN
      : subTab === 'vol9'
        ? VOLUME9_MAP_CHAIN
      : subTab === 'vol8_burial'
        ? VOLUME8_BURIAL_MAP_CHAIN
        : subTab === 'vol8_immortal'
          ? visibleVol8ImmortalChain
          : subTab === 'vol7'
            ? VOLUME7_MAP_CHAIN
            : subTab === 'vol6'
              ? VOLUME6_MAP_CHAIN
              : subTab === 'vol5'
                ? visibleVol5Chain
                : subTab === 'xiangu'
                  ? VOLUME4_XIANGU_RUINS_CHAIN
                  : subTab === 'vol4'
                    ? VOLUME4_PROVINCE_CHAIN
                    : subTab === 'vol3'
                      ? VOLUME3_EIGHT_REGIONS_CHAIN
                      : subTab === 'vol2'
                        ? VOLUME2_MAP_CHAIN
                        : VOLUME1_MAP_CHAIN;
  const effectiveSelectedMapId = activeChain.includes(selectedMapId)
    ? selectedMapId
    : activeChain[0];

  const mapSummaries = useMemo(
    () => activeChain.map((mapId) => getMapExplorationStatus(state, mapId)),
    [state, activeChain]
  );

  const activeSummary =
    mapSummaries.find((s) => s.mapId === effectiveSelectedMapId) ?? mapSummaries[0];
  const activeMap = getDisplayMap(state, effectiveSelectedMapId);
  const activeNodes = useMemo(
    () => getEffectiveMapExplorationNodes(effectiveSelectedMapId),
    [effectiveSelectedMapId]
  );
  const c03ChapterMeta = useMemo(
    () => getV12C03ChapterMetaByMapId(effectiveSelectedMapId),
    [effectiveSelectedMapId]
  );
  const c03MapSideQuests = useMemo(
    () => VOLUME12_C03_SIDE_QUESTS.filter((sq) => sq.mapId === effectiveSelectedMapId),
    [effectiveSelectedMapId]
  );
  const c04ChapterMeta = useMemo(
    () => getV12C04ChapterMetaByMapId(effectiveSelectedMapId),
    [effectiveSelectedMapId]
  );
  const c04MapSideQuests = useMemo(
    () => VOLUME12_C04_SIDE_QUESTS.filter((sq) => sq.mapId === effectiveSelectedMapId),
    [effectiveSelectedMapId]
  );
  const c04MapPuzzles = useMemo(
    () => VOLUME12_C04_PUZZLES.filter((p) => p.mapId === effectiveSelectedMapId),
    [effectiveSelectedMapId]
  );
  const isMapUnlocked = state.unlockedMaps.includes(effectiveSelectedMapId);

  const soulQuest = soulRiverQuests.find(q => q.requiredMapId === effectiveSelectedMapId)
    ?? tombCryptQuests.find(q => q.requiredMapId === effectiveSelectedMapId)
    ?? fourPolesQuests.find(q => q.requiredMapId === effectiveSelectedMapId);
  const soulStatus = soulQuest && state.quests[soulQuest.id]?.status;
  const sideChannel = soulQuest && fourPolesQuests.some(q => q.id === soulQuest.id) ? 'four_poles'
    : soulQuest && tombCryptQuests.some(q => q.id === soulQuest.id) ? 'emperor_tomb' : 'soul_river';
  const sideChannelLabel = sideChannel === 'four_poles' ? '四极' : sideChannel === 'emperor_tomb' ? '葬坑' : '魂河';
  const sideCollectionId = sideChannel === 'four_poles' ? 'ach_v12_four_poles_anchor'
    : sideChannel === 'emperor_tomb' ? 'ach_v12_tomb_guardian' : 'ach_v12_soul_river_seeker';
  const soulRelics = Object.values(state.volume12?.xiiRelics ?? {}).filter(r => r.channel === sideChannel);
  const activePuzzle: PuzzleDefinition | undefined = activePuzzleId
    ? resolveExplorationPuzzle(activePuzzleId)
    : undefined;
  const activePuzzleProg = activePuzzle
    ? getPuzzleProgress(state, activePuzzle.id)
    : undefined;
  const activeStage =
    activePuzzle && activePuzzleProg && !activePuzzleProg.solved
      ? activePuzzle.stages[Math.min(activePuzzleProg.currentStage, activePuzzle.stages.length - 1)]
      : undefined;

  const handleSelectMap = (mapId: string) => {
    setSelectedMapId(mapId);
    setActivePuzzleId(null);
    setSelectedOptionIds([]);
    setFeedback(null);
  };

  const handlePrereqDestination = (dest: PlotFlagDestination) => {
    switch (dest.type) {
      case 'chronicle':
        onNavigateToChronicle?.(dest.subTab);
        return;
      case 'quests':
        onNavigateToQuests?.();
        return;
      case 'aboveHeavens':
        onNavigateToAboveHeavens?.();
        return;
      case 'combat':
        if (dest.mapId !== XI_M17_MAP_ID && state.unlockedMaps.includes(dest.mapId)) {
          onNavigateToCombat(dest.mapId, dest.monsterId);
        } else {
          onNavigateToMap(dest.mapId !== XI_M17_MAP_ID ? dest.mapId : effectiveSelectedMapId);
        }
        return;
      case 'map':
        onNavigateToMap(
          dest.mapId && dest.mapId !== XI_M17_MAP_ID ? dest.mapId : effectiveSelectedMapId
        );
        return;
      case 'exploration_map': {
        if (dest.mapId === XI_M17_MAP_ID) return;
        if (VOLUME11_MAIN_MAP_CHAIN.includes(dest.mapId)) {
          setSubTab('vol11');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME10_ALL_MAP_CHAIN.includes(dest.mapId)) {
          setSubTab('vol10');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME9_MAP_CHAIN.includes(dest.mapId)) {
          setSubTab('vol9');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME8_BURIAL_MAP_CHAIN.includes(dest.mapId)) {
          setSubTab('vol8_burial');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME8_ALL_MAP_CHAIN.includes(dest.mapId)) {
          setSubTab('vol8_immortal');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME7_MAP_CHAIN.includes(dest.mapId)) {
          setSubTab('vol7');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME6_MAP_CHAIN.includes(dest.mapId)) {
          setSubTab('vol6');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME5_ALL_MAP_CHAIN.includes(dest.mapId)) {
          setSubTab('vol5');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME4_XIANGU_RUINS_CHAIN.includes(dest.mapId)) {
          setSubTab('xiangu');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME4_PROVINCE_CHAIN.includes(dest.mapId)) {
          setSubTab('vol4');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME3_EIGHT_REGIONS_CHAIN.includes(dest.mapId)) {
          setSubTab('vol3');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME2_MAP_CHAIN.includes(dest.mapId)) {
          setSubTab('vol2');
          setSelectedMapId(dest.mapId);
        } else if (VOLUME1_MAP_CHAIN.includes(dest.mapId)) {
          setSubTab('vol1');
          setSelectedMapId(dest.mapId);
        } else {
          onNavigateToMap(dest.mapId);
        }
        setActivePuzzleId(null);
        setSelectedOptionIds([]);
        setFeedback(null);
        return;
      }
    }
  };

  const handleOpenPuzzle = (puzzleId: string) => {
    setActivePuzzleId(puzzleId);
    setSelectedOptionIds([]);
    setFeedback(null);
  };

  const handleNodeAction = (nodeId: string, _puzzleId?: string) => {
    const res = onInvestigateNode(nodeId);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.needsPuzzleId) {
      setActivePuzzleId(res.needsPuzzleId);
      setSelectedOptionIds([]);
      return;
    }
    if (res.redirectToMapId) {
      onNavigateToMap(res.redirectToMapId, res.redirectNpcId);
      return;
    }
    if (res.redirectCombat) {
      onNavigateToCombat(res.redirectCombat.mapId, res.redirectCombat.monsterId);
      return;
    }
    if (res.redirectSkillId) {
      onNavigateToSkill(res.redirectSkillId);
      return;
    }
  };

  const handleToggleOption = (optId: string) => {
    if (!activeStage) return;
    if (activeStage.mode === 'select') {
      setSelectedOptionIds([optId]);
      return;
    }
    if (activeStage.mode === 'sequence') {
      if (selectedOptionIds.includes(optId)) {
        setSelectedOptionIds((prev) => prev.filter((id) => id !== optId));
      } else {
        setSelectedOptionIds((prev) => [...prev, optId]);
      }
      return;
    }
    // elements / combine: multi-toggle
    setSelectedOptionIds((prev) =>
      prev.includes(optId) ? prev.filter((id) => id !== optId) : [...prev, optId]
    );
  };

  const handlePuzzleSubmit = () => {
    if (!activePuzzle) return;
    const res = onSubmitPuzzle(activePuzzle.id, selectedOptionIds);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.stageAdvanced || res.solved) {
      setSelectedOptionIds([]);
    }
  };

  const handleHintClick = (tier: 1 | 2 | 3) => {
    if (!activePuzzle) return;
    const res = onRevealPuzzleHint(activePuzzle.id, tier);
    setFeedback({ ok: res.ok, text: res.message });
  };

  const handleRealmEncounter = () => {
    const res = onSecretRealmEncounter(effectiveSelectedMapId);
    setFeedback({ ok: res.ok, text: `【${res.title}】${res.message}` });
  };

  const currentMainGoalSummary = useMemo(() => {
    const nextPending = mapSummaries.find((s) => s.mainDone < s.mainTotal);
    if (!nextPending) {
      if (subTab === 'vol12') {
        return '第十二卷《诡异高原》二十八处探索节点与终局通道已全部贯通！可前往【第十二卷 · 诡异高原】总览查看三条主通道、古地府档案与终局祭坛决战。';
      }
      if (subTab === 'vol11') {
        return '第十一卷《上苍之上》十七处外围探索区域与解谜已全部贯通！可前往【上苍之上】总览查看净化与典藏进度。';
      }
      if (subTab === 'vol10') {
        return '第十卷《堤坝彼岸·终极古地》十三处域外禁区古迹与解谜已全部贯通！可前往【终极古地】总览查看十卷收束档案与上苍远眺记录。';
      }
      if (subTab === 'vol9') {
        return '第九卷《界海·万界沉浮》十大海域古迹与接引古殿已全部贯通！可前往【终极古地】筹备七步跨越界海堤坝。';
      }
      if (subTab === 'vol8_burial') {
        return '第八卷《独立葬土世界》八大葬土秘境主线已全部贯通！可前往【仙域葬土】推进长生古路双线交汇。';
      }
      if (subTab === 'vol8_immortal') {
        return '第八卷《仙域长生纪元》主线古迹已全部贯通！可前往【界海沉浮】筹备渡舟开启第九卷界海远航。';
      }
      if (subTab === 'vol7') {
        return '第七卷《异域·边荒烽火与不朽王影》八大战区古迹与解谜已全部贯通！可前往左侧【边荒战局】查看战史终章与下一卷线索。';
      }
      if (subTab === 'vol6') {
        return '第六卷《异域·不朽王族》七大战区主线已全部贯通！可前往【边荒战局】开启第七卷大规模战争篇。';
      }
      if (subTab === 'vol5') {
        return '第五卷《九天十地·边荒帝关前奏》主线已全部贯通！可前往【异域王族】跨越天渊进入第六卷。';
      }
      if (subTab === 'xiangu') {
        return '仙古遗地四层核心探索已全部贯通！九天十地伏笔已归档，可前往第五卷【九天帝关】。';
      }
      if (subTab === 'vol4') {
        return '第四卷《三千道州》九大正式道州与书院外山主线已全部贯通！可切至【仙古遗地（四层）】或【三千道州】主界面深化书院与势力历练。';
      }
      if (subTab === 'vol3') {
        return '第三卷《下界八域》八大古域主线已全部贯通！可前往【三千道州】开启第四卷上界风云篇。';
      }
      return subTab === 'vol2'
        ? '第二卷《北海鲲鹏巢》五层秘境主线已全部贯通！可切换至【第三卷《下界八域》】或左侧【虚神界】开启八域风云篇。'
        : '第一卷《石村与大荒》主线已全部贯通！可切换至【第二卷《北海鲲鹏巢》】开启深度探索。';
    }
    return `当前主线进度：【${nextPending.mapName}】（${nextPending.mainDone}/${nextPending.mainTotal}）· 待完成：${nextPending.missingMainItems[0] ?? '推进区域探索'}`;
  }, [mapSummaries, subTab]);

  const activePityRows = useMemo(() => {
    return Object.entries(state.pityCounters ?? {})
      .filter(([, count]) => count > 0)
      .map(([key, count]) => {
        const [monsterId, itemId] = key.split(':');
        const mob = getDisplayMonster(state, monsterId);
        const item = getDisplayItem(state, itemId);
        const rawMob = MONSTERS[monsterId];
        const drop = rawMob?.drops.find((d) => d.itemId === itemId);
        const threshold =
          !rawMob || !drop
            ? 8
            : drop.chance >= 0.999
              ? 1
              : rawMob.tier === 'elite'
                ? 4
                : rawMob.tier === 'boss' || drop.chance <= 0.35
                  ? 6
                  : 8;
        return {
          key,
          monsterName: mob?.name ?? monsterId,
          itemName: item?.name ?? itemId,
          count,
          threshold,
        };
      });
  }, [state]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <div>
          <div className="text-[11px] text-[#C9A96E] tracking-[0.2em]">
            {subTab === 'vol12'
              ? '第十二卷诡异高原 · 魂河 / 天帝葬坑 / 四极浮土 / 高原外围 / 缓冲地带 / 高原核心 / 黑暗祭坛 / 古地府二十八域'
              : subTab === 'vol11'
              ? '第十一卷上苍之上 · 余烬之境 / 失落古迹 / 黑暗边缘 / 绝地彼岸 / 终局投影十七处外围探索与公平解谜'
              : subTab === 'vol10'
                ? '第十卷堤坝彼岸·终极古地 · 跨越界海堤坝 / 古代尸骸带 / 黑暗之地 / 深层接引古殿 / 终极古地八道公平三阶提示解谜'
              : subTab === 'vol9'
                ? '第九卷界海万界沉浮 · 六大破碎世界碎片独立局部法则 / 四大接引古殿 / 堤坝前沿八道公平三阶提示解谜'
                : subTab === 'vol8_burial'
                  ? '第八卷独立葬土世界 · 墨色暗金八大秘境探索与古葬/万物土/轮回/记忆公平三阶提示解谜'
                  : subTab === 'vol8_immortal'
                    ? '第八卷仙域长生纪元 · 仙域八区与双线交汇长生古路前段（仙古石碑 / 仙王道纹 / 传送阵 / 双界星印解谜）'
                    : subTab === 'vol7'
                      ? '第七卷大规模边荒战争 · 八大战区探索与四座公平三阶提示解谜（前线大营 → 战后遗迹群）'
                      : subTab === 'vol6'
                        ? '第六卷异域潜入与调查 · 天渊跨界与王族外围七大战区'
                        : subTab === 'vol5'
                          ? '第五卷九天十地 · 边荒帝关前奏与原始帝城六阶段调查'
                          : subTab === 'xiangu'
                            ? '第四卷高潮探索 · 仙古遗地四层结构（外围遗迹 → 古代战场 → 传承区域 → 核心遗迹）'
                            : subTab === 'vol4'
                              ? '第四卷上界风云 · 三千道州正式开放地图（接引古殿 · 七大道州 · 天神书院外山）'
                              : subTab === 'vol3'
                                ? '第三卷世界探索 · 下界八域（荒·火·石·沧·青·雷·魔·玄）'
                                : subTab === 'vol2'
                                  ? '第二卷深度探索 · 北海五层秘境与三关传承试炼'
                                  : subTab === 'ten_fiends'
                                    ? '太古十凶长期传承体系 · 鲲鹏五阶成长与九凶古史伏笔'
                                    : '第一卷剧情链 · 探索与公平解谜体系'}
          </div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3] mt-1">
            {subTab === 'vol12'
              ? '古迹探索 · 第十二卷《诡异高原》'
              : subTab === 'vol11'
              ? '古迹探索 · 第十一卷《上苍之上》'
              : subTab === 'vol10'
                ? '古迹探索 · 第十卷《堤坝彼岸·终极古地》'
              : subTab === 'vol9'
                ? '古迹探索 · 第九卷《界海·万界沉浮》'
                : subTab === 'vol8_burial'
                  ? '古迹探索 · 第八卷《葬土世界》'
                  : subTab === 'vol8_immortal'
                    ? '古迹探索 · 第八卷《仙域与长生古路》'
                    : subTab === 'vol7'
                      ? '古迹探索 · 第七卷《边荒烽火》'
                      : subTab === 'vol6'
                        ? '古迹探索 · 第六卷《异域王族》'
                        : subTab === 'vol5'
                          ? '古迹探索 · 第五卷《九天帝关》'
                          : subTab === 'xiangu'
                            ? '古迹探索 · 仙古遗地（四层）'
                            : subTab === 'vol4'
                              ? '古迹探索 · 第四卷《三千道州》'
                              : subTab === 'vol3'
                                ? '古迹探索 · 第三卷《下界八域》'
                                : subTab === 'vol2'
                                  ? '古迹探索 · 第二卷《北海鲲鹏巢》'
                                  : subTab === 'ten_fiends'
                                    ? '太古十凶传承殿'
                                    : '古迹探索 · 第一卷《石村与大荒》'}
          </h1>
          <p className="text-xs text-[#A8A090] mt-1">{currentMainGoalSummary}</p>
        </div>

        <div className="flex flex-wrap gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="exploration-tab-vol1"
            onClick={() => {
              setSubTab('vol1');
              setSelectedMapId(VOLUME1_MAP_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol1'
                ? 'bg-[#C9A96E] text-[#111317] font-semibold border-[#C9A96E]'
                : 'bg-[#151921] text-[#A8A090] border-[#E8E2D5]/12 hover:text-[#F5EFE3]'
            }`}
          >
            第一卷《石村与大荒》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol2"
            onClick={() => {
              setSubTab('vol2');
              setSelectedMapId(VOLUME2_MAP_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol2'
                ? 'bg-[#C9A96E] text-[#111317] font-semibold border-[#C9A96E]'
                : 'bg-[#151921] text-[#A8A090] border-[#E8E2D5]/12 hover:text-[#F5EFE3]'
            }`}
          >
            第二卷《北海鲲鹏巢》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol3"
            onClick={() => {
              setSubTab('vol3');
              setSelectedMapId(VOLUME3_EIGHT_REGIONS_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol3'
                ? 'bg-[#C9A96E] text-[#111317] font-semibold border-[#C9A96E]'
                : 'bg-[#151921] text-[#A8A090] border-[#E8E2D5]/12 hover:text-[#F5EFE3]'
            }`}
          >
            第三卷《下界八域》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol4"
            onClick={() => {
              setSubTab('vol4');
              setSelectedMapId(VOLUME4_PROVINCE_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol4'
                ? 'bg-[#C9A96E] text-[#111317] font-semibold border-[#C9A96E]'
                : 'bg-[#151921] text-[#A8A090] border-[#E8E2D5]/12 hover:text-[#F5EFE3]'
            }`}
          >
            第四卷《三千道州》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-xiangu"
            onClick={() => {
              setSubTab('xiangu');
              setSelectedMapId(VOLUME4_XIANGU_RUINS_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'xiangu'
                ? 'bg-[#9E7AC4] text-[#111317] font-semibold border-[#9E7AC4]'
                : 'bg-[#151921] text-[#C8A6F0] border-[#9E7AC4]/35 hover:text-[#F5EFE3]'
            }`}
          >
            仙古遗地（四层）
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol5"
            onClick={() => {
              setSubTab('vol5');
              setSelectedMapId(VOLUME5_BORDERLAND_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol5'
                ? 'bg-[#B84A39] text-[#F5EFE3] font-semibold border-[#B84A39]'
                : 'bg-[#151921] text-[#F0A496] border-[#B84A39]/35 hover:text-[#F5EFE3]'
            }`}
          >
            第五卷《九天帝关》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol6"
            onClick={() => {
              setSubTab('vol6');
              setSelectedMapId(VOLUME6_MAP_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol6'
                ? 'bg-purple-700 text-[#F5EFE3] font-semibold border-purple-400'
                : 'bg-[#151921] text-purple-300 border-purple-500/35 hover:text-[#F5EFE3]'
            }`}
          >
            第六卷《异域王族》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol7"
            onClick={() => {
              setSubTab('vol7');
              setSelectedMapId(VOLUME7_MAP_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol7'
                ? 'bg-red-700 text-[#F5EFE3] font-semibold border-red-400'
                : 'bg-[#151921] text-red-300 border-red-500/40 hover:text-[#F5EFE3]'
            }`}
          >
            第七卷《边荒烽火》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol8-immortal"
            onClick={() => {
              setSubTab('vol8_immortal');
              setSelectedMapId(visibleVol8ImmortalChain[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol8_immortal'
                ? 'bg-cyan-600 text-[#07131B] font-semibold border-cyan-300'
                : 'bg-[#101922] text-cyan-200 border-cyan-400/35 hover:text-[#F5EFE3]'
            }`}
          >
            第八卷《仙域与古路》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol8-burial"
            onClick={() => {
              setSubTab('vol8_burial');
              setSelectedMapId(VOLUME8_BURIAL_MAP_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol8_burial'
                ? 'bg-amber-700 text-[#FAF3E0] font-semibold border-amber-400'
                : 'bg-[#15110C] text-amber-300 border-amber-700/45 hover:text-[#F5EFE3]'
            }`}
          >
            第八卷《葬土世界》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol9"
            onClick={() => {
              setSubTab('vol9');
              setSelectedMapId(VOLUME9_MAP_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol9'
                ? 'bg-cyan-500 text-[#06131C] font-semibold border-cyan-200'
                : 'bg-[#0C1924] text-cyan-200 border-cyan-400/45 hover:text-[#F5EFE3]'
            }`}
          >
            第九卷《界海沉浮》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol10"
            onClick={() => {
              setSubTab('vol10');
              setSelectedMapId(VOLUME10_ALL_MAP_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol10'
                ? 'bg-stone-300 text-[#121110] font-semibold border-amber-300'
                : 'bg-[#161514] text-stone-200 border-stone-600/60 hover:text-[#F5EFE3]'
            }`}
          >
            第十卷《终极古地》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol11"
            onClick={() => {
              setSubTab('vol11');
              setSelectedMapId(VOLUME11_MAIN_MAP_CHAIN[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol11'
                ? 'bg-[#E5DCF8] text-[#140E22] font-semibold border-[#C8B2F5]'
                : 'bg-[#171324] text-[#DFD3FA] border-[#B496EC]/45 hover:text-[#FAF7FF]'
            }`}
          >
            第十一卷《上苍之上》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-vol12"
            onClick={() => {
              setSubTab('vol12');
              setSelectedMapId(VOLUME12_ALL_MAP_IDS[0]);
              setActivePuzzleId(null);
            }}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'vol12'
                ? 'bg-[#F5D6D6] text-[#220B0B] font-semibold border-[#E08A8A]'
                : 'bg-[#201116] text-[#F1D5D5] border-[#B65E5E]/45 hover:text-[#FFF5F5]'
            }`}
          >
            第十二卷《诡异高原》
          </button>
          <button
            type="button"
            data-testid="exploration-tab-ten-fiends"
            onClick={() => setSubTab('ten_fiends')}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'ten_fiends'
                ? 'bg-[#C9A96E] text-[#111317] font-semibold border-[#C9A96E]'
                : 'bg-[#151921] text-[#A8A090] border-[#E8E2D5]/12 hover:text-[#F5EFE3]'
            }`}
          >
            十凶传承殿
          </button>
          <button
            type="button"
            onClick={() => setSubTab('journal')}
            className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
              subTab === 'journal'
                ? 'bg-[#C9A96E] text-[#111317] font-semibold border-[#C9A96E]'
                : 'bg-[#151921] text-[#A8A090] border-[#E8E2D5]/12 hover:text-[#F5EFE3]'
            }`}
          >
            探索日志（{exp.collectedClueNotes.length}）
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-2.5 rounded-xs border text-xs leading-relaxed ${
            feedback.ok
              ? 'bg-[#4C9A7A]/12 border-[#4C9A7A]/40 text-[#9AD9BC]'
              : 'bg-[#B84A39]/12 border-[#B84A39]/40 text-[#E89B8E]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {subTab === 'journal' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Collected Clue Notes */}
          <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
            <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
              已收录古迹线索笔记（{exp.collectedClueNotes.length}）
            </h2>
            {exp.collectedClueNotes.length === 0 ? (
              <p className="text-xs text-[#787266] py-4">
                暂未收集线索笔记。请在「剧情探索与解谜」中展开调查或查看古迹谜题，系统会自动收录所有关键文字线索。
              </p>
            ) : (
              <ul className="space-y-2">
                {exp.collectedClueNotes.map((note, idx) => (
                  <li
                    key={`${note}-${idx}`}
                    className="p-3 bg-[#1A1F29] border-l-2 border-[#C9A96E]/60 rounded-xs text-xs text-[#D6CEBE] leading-relaxed"
                  >
                    <span className="font-num text-[#C9A96E] mr-2">#{idx + 1}</span>
                    {note}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Puzzle Records & Drop Pity */}
          <div className="space-y-5">
            <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
              <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                解谜档案与完美记录
              </h2>
              <div className="space-y-2">
                {Object.values(EXPLORATION_PUZZLES).map((puz) => {
                  const prog = exp.puzzles[puz.id];
                  const solved = Boolean(prog?.solved);
                  return (
                    <div
                      key={puz.id}
                      className="p-3 bg-[#1A1F29] border border-[#E8E2D5]/8 rounded-xs flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#F5EFE3]">{puz.title}</div>
                        <div className="text-[11px] text-[#8E8677] mt-0.5">
                          {PUZZLE_TYPE_LABELS[puz.type]} · 所属：{getDisplayMap(state, puz.mapId).name}
                        </div>
                      </div>
                      <div className="text-right font-num shrink-0">
                        {solved ? (
                          <span className="text-[#7EC8A7]">
                            已破解{prog?.perfectClear ? ' · 无提示完美' : ''}
                          </span>
                        ) : (
                          <span className="text-[#8E8677]">
                            未破解（尝试 {prog?.attempts ?? 0} 次）
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
              <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                掉落保底追踪（永不重置）
              </h2>
              <p className="text-[11px] text-[#8E8677]">
                精英怪 4 次必出、首领/稀有掉落 6 次必出、普通掉落 8 次必出；保底进度随存档持久保存。
              </p>
              {activePityRows.length === 0 ? (
                <p className="text-xs text-[#706A5F] py-2">当前暂无累计中的未命中保底记录。</p>
              ) : (
                <div className="space-y-1.5">
                  {activePityRows.map((row) => (
                    <div
                      key={row.key}
                      className="flex items-center justify-between text-xs px-3 py-2 bg-[#1A1F29] rounded-xs"
                    >
                      <span className="text-[#D6CEBE]">
                        {row.monsterName} → <span className="text-[#E2C896]">{row.itemName}</span>
                      </span>
                      <span className="font-num text-[#7EC8A7]">
                        保底 {row.count}/{row.threshold}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : subTab === 'ten_fiends' ? (
        (() => {
          const kpEntry = tenFiends.entries.kunpeng;
          const kpDef = TEN_FIENDS.kunpeng;
          const kpBonuses = getKunpengActiveBonuses(state);
          const kpNext = checkKunpengNextStage(state);
          const veiledFiends = TEN_FIEND_LIST.filter((f) => f.id !== 'kunpeng');

          return (
            <div data-testid="ten-fiends-hall" className="space-y-6">
              {/* Kunpeng Main 5-Stage Growth Inheritance */}
              <section className="p-5 bg-[#151921] border border-[#C9A96E]/35 rounded-xs space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#E8E2D5]/10 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif-title text-xl font-bold text-[#E2C896]">
                        {kpDef.name} · {kpDef.epithet}
                      </h2>
                      <span className="font-num text-xs text-[#7EC8A7] border border-[#4C9A7A]/40 px-2 py-0.5 rounded-xs">
                        当前阶位：第 {kpEntry.stage} / 5 阶
                      </span>
                      {state.combatBuild?.activeTitle && (
                        <span className="text-xs text-[#E2C896] border border-[#C9A96E]/40 px-2 py-0.5 rounded-xs">
                          称号：{state.combatBuild.activeTitle}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#BDB5A5] mt-1">{kpDef.rumorSummary}</p>
                  </div>

                  <div className="shrink-0">
                    <button
                      type="button"
                      data-testid="advance-kunpeng-stage-btn"
                      disabled={!kpNext.canAdvance}
                      onClick={() => {
                        const res = onAdvanceKunpengStage();
                        setFeedback({ ok: res.ok, text: res.message });
                      }}
                      className="px-4 py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer"
                    >
                      {kpNext.canAdvance && kpNext.nextStageSpec
                        ? `参悟进阶：第 ${kpNext.nextStageSpec.stage} 阶「${kpNext.nextStageSpec.name}」`
                        : kpNext.reason ?? '暂未满足进阶条件'}
                    </button>
                  </div>
                </div>

                {/* Active Kunpeng Bonuses Strip */}
                <div className="p-3 bg-[#11151C] border border-[#E8E2D5]/8 rounded-xs flex flex-wrap gap-x-5 gap-y-1 text-xs font-num text-[#7EC8A7]">
                  <span className="text-[#A8A090] font-sans">当前生效加持：</span>
                  <span>闪避 +{(kpBonuses.dodgeRate * 100).toFixed(0)}%</span>
                  <span>攻速 +{(kpBonuses.attackSpeed * 100).toFixed(0)}%</span>
                  <span>移速 +{kpBonuses.moveSpeed.toFixed(0)}</span>
                  <span>连击 +{(kpBonuses.comboRate * 100).toFixed(0)}%</span>
                  <span>北海水域战力 +{(kpBonuses.waterAdaptBonus * 100).toFixed(0)}%</span>
                  <span>身法转攻击 {(kpBonuses.agilityToAtkRatio * 100).toFixed(0)}%</span>
                  <span>闪避反掠：{kpBonuses.hasDodgeCounter ? '已开启' : '二阶解锁'}</span>
                </div>

                {/* 5 Growth Stages Grid */}
                <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
                  {kpDef.stages.map((st) => {
                    const reached = kpEntry.stage >= st.stage;
                    const isNext = kpEntry.stage + 1 === st.stage;
                    return (
                      <div
                        key={st.stage}
                        className={`p-3 rounded-xs border space-y-1.5 text-xs ${
                          st.futureLocked
                            ? 'bg-[#12151C] border-dashed border-[#9E7AC4]/40 opacity-80'
                            : reached
                              ? 'bg-[#182220] border-[#4C9A7A]/50'
                              : isNext
                                ? 'bg-[#1D222D] border-[#C9A96E]/55'
                                : 'bg-[#141820] border-[#E8E2D5]/8 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between font-num">
                          <span className="font-bold text-[#F5EFE3]">
                            {st.stage}阶 · {st.name}
                          </span>
                          <span
                            className={
                              st.futureLocked
                                ? 'text-[#C8A6F0] text-[10px]'
                                : reached
                                  ? 'text-[#7EC8A7] text-[10px]'
                                  : 'text-[#8E8677] text-[10px]'
                            }
                          >
                            {st.futureLocked ? '仙域预留' : reached ? '已达' : '未达'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#BDB5A5] leading-relaxed">
                          {st.effectSummary}
                        </p>
                        <div className="text-[11px] text-[#E2C896] pt-1 border-t border-[#E8E2D5]/8">
                          {st.requirementText}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Other 9 Veiled Ten Fiends (Rumors / Stele Traces Only) */}
              <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                    太古其余九凶 · 古史残闻图谱（仅传闻与残碑线索，绝不提前解锁）
                  </h2>
                  <span className="font-num text-xs text-[#8E8677]">
                    已收录传闻：{veiledFiends.filter((f) => tenFiends.entries[f.id]?.rumorDiscovered).length} / 9
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {veiledFiends.map((fiend) => {
                    const entry = tenFiends.entries[fiend.id];
                    const known = Boolean(entry?.rumorDiscovered);
                    return (
                      <div
                        key={fiend.id}
                        className={`p-3.5 rounded-xs border space-y-1.5 ${
                          known
                            ? 'bg-[#191E29] border-[#9E7AC4]/35'
                            : 'bg-[#12151B] border-[#E8E2D5]/8 opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-serif-title text-sm font-bold text-[#F5EFE3]">
                            {known ? fiend.name : fiend.veiledName}
                          </span>
                          <span className="text-[10px] text-[#C8A6F0]">
                            {known ? '传闻已录' : '深藏古史'}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#E2C896]">
                          {known ? fiend.epithet : fiend.domain}
                        </div>
                        <p className="text-[11px] text-[#A8A090] leading-relaxed">
                          {known ? fiend.rumorSummary : fiend.steleTraceHint}
                        </p>
                        <div className="text-[10px] text-[#787266] pt-1">
                          状态：第 0 阶（待后续纪元高阶篇章开放传承）
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          );
        })()
      ) : (
        <>
          {/* World Exploration Progress Tree */}
          <section className="p-4 bg-[#151921] border border-[#C9A96E]/20 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-sm font-bold text-[#E2C896]">
                {subTab === 'vol12'
                  ? '第十二卷《诡异高原》二十八处路线（三条主通道全部贯通后方入高原外围 · 缓冲地带 · 核心 · 黑暗祭坛 · 独立古地府隐藏线）'
                  : subTab === 'vol11'
                  ? '第十一卷《上苍之上》十七处探索路线（白玉锚界台 → 五篇十六域 · 受限参照区不开放常规探索）'
                  : subTab === 'vol10'
                    ? '第十卷《堤坝彼岸·终极古地》十三处域外路线（堤坝彼岸五区 → 黑暗之地四域 → 终极古地四境 · 上苍通道保持严封）'
                  : subTab === 'vol9'
                    ? '第九卷《界海·万界沉浮》十大海域路线（筹备港 → 初始航道 → 六大破碎世界 → 接引古殿 → 黑潮海域 → 堤坝前沿）'
                    : subTab === 'vol8_burial'
                      ? '第八卷《独立葬土世界》八大秘境路线（葬族聚落安全枢纽 → 古葬坑 → 万物土脉 → 生死古渊 → 葬王古殿外围）'
                      : subTab === 'vol8_immortal'
                        ? '第八卷《仙域长生纪元》仙域与长生古路路线（接引净土 → 古老仙城 → 仙药古谷 → 法则碑林 → 长生古路前段）'
                        : subTab === 'vol7'
                          ? '第七卷《异域·边荒烽火与不朽王影》八大战区路线（前线大营 → 防御阵线 → 界壁裂域 → 补给通道 → 古战场深处 → 前沿据点 → 罪州烽火 → 战后遗迹群）'
                          : subTab === 'vol6'
                            ? '第六卷《异域·不朽王族》七大战区路线（天渊跨界 → 黑砂集安全聚落 → 王族外围与祖地遗迹 → 帝族历史封存区外围）'
                            : subTab === 'vol5'
                              ? '第五卷《九天十地·边荒帝关前奏》星图路线（九天外域 → 遗民谷 → 古战线 → 帝关正门 → 原始帝城）'
                              : subTab === 'xiangu'
                                ? '仙古遗地四层递进路线（外围遗迹 → 古代战场 → 传承区域 → 核心遗迹，严守九天十地伏笔边界）'
                                : subTab === 'vol4'
                                  ? '第四卷《三千道州》九大核心站路线（接引古殿 → 七大道州 → 天神书院外山，原创道州均标注提示）'
                                  : subTab === 'vol3'
                                    ? '第三卷《下界八域》八大古域路线（逐域开放、自由重返，已重复清理区域自动启防刷收益递减）'
                                    : subTab === 'vol2'
                                      ? '第二卷《北海鲲鹏巢》五层探索路线（需先通关第一卷获取初步探索资格并达炼虚期）'
                                      : '第一卷探索路线树（主线必需 A 类决定区域推进，B/C 支线隐藏绝不卡关）'}
              </h2>
              <span className="text-[11px] text-[#8E8677] font-num">
                已完成节点：{exp.completedNodes.length} · 剧情标记：{state.lore.plotFlags.length}
                {subTab === 'vol11' && state.aboveHeavens?.xiExploreStatBonuses && (
                  <>
                    {' '}
                    · 探索固化：ATK+{formatCompactCn(state.aboveHeavens.xiExploreStatBonuses.atk ?? 0)} DEF+
                    {formatCompactCn(state.aboveHeavens.xiExploreStatBonuses.def ?? 0)} HP+
                    {formatCompactCn(state.aboveHeavens.xiExploreStatBonuses.maxHp ?? 0)}
                  </>
                )}
                {subTab === 'vol12' && state.volume12?.v12ExploreStatBonuses && (
                  <>
                    {' '}
                    · 探索固化：ATK+{formatCompactCn(state.volume12.v12ExploreStatBonuses.atk ?? 0)} DEF+
                    {formatCompactCn(state.volume12.v12ExploreStatBonuses.def ?? 0)} HP+
                    {formatCompactCn(state.volume12.v12ExploreStatBonuses.maxHp ?? 0)}
                  </>
                )}
              </span>
              {subTab === 'vol12' && onNavigateToVolume12 && (
                <button
                  type="button"
                  data-testid="exploration-open-v12-terminal"
                  onClick={onNavigateToVolume12}
                  className="px-2.5 py-1 text-[11px] bg-[#C9A96E]/15 border border-[#C9A96E]/45 text-[#E2C896] hover:bg-[#C9A96E]/25 rounded-xs cursor-pointer"
                >
                  前往诡异高原终端
                </button>
              )}
            </div>

            <div
              className={`grid grid-cols-1 sm:grid-cols-2 ${
                subTab === 'vol4'
                  ? 'lg:grid-cols-3'
                  : subTab === 'vol3' || subTab === 'xiangu' || subTab === 'vol6' || subTab === 'vol7'
                    ? 'lg:grid-cols-4'
                    : 'lg:grid-cols-5'
              } gap-2.5`}
            >
              {mapSummaries.map((sum, idx) => {
                const isSelected = sum.mapId === effectiveSelectedMapId;
                const unlocked = state.unlockedMaps.includes(sum.mapId);
                const compactCardTitle =
                  subTab === 'xiangu'
                    ? sum.mapName.replace(/^仙古遗地·/, '')
                    : subTab === 'vol4'
                      ? sum.mapName.replace(/^三千道州·/, '')
                      : sum.mapName;
                return (
                  <button
                    key={sum.mapId}
                    type="button"
                    onClick={() => handleSelectMap(sum.mapId)}
                    className={`p-3 rounded-xs border text-left transition-colors cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-[#1F2531] border-[#C9A96E]'
                        : unlocked
                          ? 'bg-[#191E28] border-[#E8E2D5]/10 hover:border-[#C9A96E]/45'
                          : 'bg-[#12151B] border-[#E8E2D5]/6 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      <span className="font-num text-[#8E8677]">
                        {subTab === 'xiangu' ? `第 ${idx + 1} 层` : `第 ${idx + 1} 站`}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-xs border text-[10px] ${getStatusBadgeStyle(sum.statusCode)}`}
                      >
                        {sum.statusLabel}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-[#F5EFE3] truncate" title={sum.mapName}>
                      {compactCardTitle}
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-num text-[#A8A090]">
                      <span>主线 {sum.mainDone}/{sum.mainTotal}</span>
                      <span>谜题 {sum.puzzlesSolved}/{sum.puzzlesTotal}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Selected Map Overview + Secret Realm Panel */}
          <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif-title text-xl font-bold text-[#F5EFE3]">
                    {activeMap.name}
                  </h2>
                  <span className="px-2 py-0.5 text-[11px] rounded-xs bg-[#202632] text-[#E2C896] border border-[#C9A96E]/25">
                    {ZONE_LABELS[(activeMap.zoneType ?? 'adventure') as MapZoneType] ?? '探索区域'}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[11px] rounded-xs border ${getStatusBadgeStyle(activeSummary.statusCode)}`}
                  >
                    {activeSummary.statusLabel}
                  </span>
                  {VOLUME3_EIGHT_REGIONS_CHAIN.includes(effectiveSelectedMapId) && (
                    <span className="px-2 py-0.5 text-[11px] rounded-xs bg-[#182127] text-[#8AB8F5] border border-[#5B8FD6]/35 font-num">
                      {getRegionalDiminishingMultiplier(state, effectiveSelectedMapId).label}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#BDB5A5] leading-relaxed">{activeMap.description}</p>
                {activeMap.specialRuleSummary && (
                  <p className="text-[11px] text-[#7EC8A7]">
                    区域机制：{activeMap.specialRuleSummary}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigateToMap(effectiveSelectedMapId)}
                  className="px-3 py-1.5 text-xs border border-[#E8E2D5]/15 text-[#D6CEBE] hover:border-[#C9A96E] rounded-xs cursor-pointer"
                >
                  查看地图详情
                </button>
                {activeMap.type !== 'safe' && isMapUnlocked && (
                  <button
                    type="button"
                    onClick={() => onNavigateToCombat(effectiveSelectedMapId)}
                    className="px-3 py-1.5 text-xs bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold rounded-xs cursor-pointer"
                  >
                    前往本区历练战斗
                  </button>
                )}
              </div>
            </div>

            {/* Sub-areas */}
            {activeMap.subAreas && activeMap.subAreas.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#E8E2D5]/8">
                {activeMap.subAreas.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-2.5 bg-[#1A1F29] border border-[#E8E2D5]/8 rounded-xs"
                  >
                    <div className="text-xs font-semibold text-[#E2C896]">{sub.name}</div>
                    <div className="text-[11px] text-[#8E8677] mt-0.5">{sub.summary}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Unlock warning if locked */}
            {!isMapUnlocked && (
              <div className="p-3 bg-[#B84A39]/12 border border-[#B84A39]/35 rounded-xs text-xs text-[#E89B8E] space-y-1">
                <div className="font-semibold">当前区域尚未解锁</div>
                <div>
                  需达到境界：{getRealmByIndex(activeMap.unlockCondition.minRealmIndex ?? 0).fullName}
                  {activeMap.unlockCondition.requiredExplorationMapId
                    ? `，并完成【${getDisplayMap(state, activeMap.unlockCondition.requiredExplorationMapId).name}】的全部 A 类主线探索`
                    : ''}
                  。
                </div>
              </div>
            )}

            {/* Missing main checklist */}
            {activeSummary.missingMainItems.length > 0 && (
              <div className="p-3 bg-[#1A1F29] border border-[#C9A96E]/25 rounded-xs text-xs">
                <span className="text-[#E2C896] font-semibold">本图推进待完成主线：</span>
                <span className="text-[#D6CEBE]">
                  {activeSummary.missingMainItems.join(' → ')}
                </span>
              </div>
            )}

            {/* Secret Realm / Historical Trial Special Progress Panel */}
            {(MAPS[effectiveSelectedMapId]?.zoneType === 'secret_realm' ||
              MAPS[effectiveSelectedMapId]?.zoneType === 'historical_trial') && (() => {
                const srCdEnd = exp.repeatableCooldowns?.[`secret_realm:${effectiveSelectedMapId}`] ?? 0;
                const srCdRem = srCdEnd > nowMs ? Math.ceil((srCdEnd - nowMs) / 1000) : 0;
                return (
                  <div className="p-4 bg-[#181D27] border border-[#9E7AC4]/35 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#C8A6F0]">
                          秘境独立探索度（可反复探查 · 每次 30 分钟冷却）
                        </span>
                        <span className="font-num text-[#E2C896]">
                          {activeSummary.secretRealmProgress}%
                        </span>
                      </div>
                      <div className="h-2 bg-[#101319] rounded-xs overflow-hidden">
                        <div
                          className="h-full bg-[#9E7AC4] transition-all"
                          style={{ width: `${Math.min(100, activeSummary.secretRealmProgress)}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-[#8E8677] font-num">
                        已触发秘境奇遇：{exp.secretRealmEncounters[effectiveSelectedMapId] ?? 0} 次
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!isMapUnlocked || srCdRem > 0}
                      onClick={handleRealmEncounter}
                      className="px-4 py-2 text-xs font-semibold bg-[#9E7AC4] hover:bg-[#B08ED6] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs transition-colors cursor-pointer shrink-0 font-num"
                    >
                      {srCdRem > 0
                        ? `冷却中 ${formatCountdownMmSs(srCdRem)}`
                        : '探索秘境机缘（30分钟冷却）'}
                    </button>
                  </div>
                );
              })()}
          </section>

          {/* Volume 2 Layer 5 Part 1: Interactive 5-Wave Kunpeng Agility Trial Workbench */}
          {effectiveSelectedMapId === 'kunpeng_trial_sanctum' && (() => {
            const trial = exp.kunpengAgilityTrial;
            const cleared =
              Boolean(trial?.cleared) ||
              exp.completedNodes.includes('node_v2_kpt_trial_1_agility');
            const wave =
              trial?.started && !cleared
                ? KUNPENG_AGILITY_TRIAL_WAVES[trial.currentWave]
                : undefined;

            return (
              <section
                data-testid="agility-trial-workbench"
                className="p-5 bg-[#171C26] border border-[#4C9A7A]/45 rounded-xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-[#7EC8A7]">
                      第一关独立机制 · 身法闪避与出手时机试炼（非单纯数值碾压）
                    </div>
                    <h3 className="font-serif-title text-lg font-bold text-[#F5EFE3] mt-0.5">
                      九万里道台 · 扶摇五重风浪互动台
                    </h3>
                  </div>
                  {!cleared && !trial?.started && (
                    <button
                      type="button"
                      data-testid="start-agility-trial-btn"
                      disabled={!isMapUnlocked}
                      onClick={() => {
                        const res = onStartAgilityTrial();
                        setFeedback({ ok: res.ok, text: res.message });
                      }}
                      className="px-4 py-2 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DAE8C] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#0D1114] rounded-xs cursor-pointer"
                    >
                      {trial?.attempts ? '重新登台挑战（无损重试）' : '登台开启身法试炼'}
                    </button>
                  )}
                </div>

                {cleared ? (
                  <div className="p-3.5 bg-[#4C9A7A]/15 border border-[#4C9A7A]/40 rounded-xs text-xs text-[#9AD9BC]">
                    第一关「身法试炼」已圆满通过！请继续挑战第二关力量试炼（鲲鹏阴阳镇殿神将）与第三关传承理解终试。
                  </div>
                ) : wave && trial ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs font-num">
                      <span className="text-[#E2C896] font-semibold">
                        当前波次：{wave.title}（{trial.currentWave + 1} / {KUNPENG_AGILITY_TRIAL_WAVES.length}）
                      </span>
                      <span className="text-[#7EC8A7]">道台稳定度：{trial.integrity}</span>
                    </div>
                    <div className="h-2 bg-[#101319] rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-[#4C9A7A] transition-all"
                        style={{ width: `${Math.min(100, trial.integrity)}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#F5EFE3] bg-[#12161E] p-3 border border-[#C9A96E]/25 rounded-xs leading-relaxed">
                      {wave.telegraph}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {wave.options.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`agility-wave-opt-${opt.id}`}
                          onClick={() => {
                            const res = onSubmitAgilityWave(opt.id);
                            setFeedback({ ok: res.ok, text: res.message });
                          }}
                          className="p-3 bg-[#1D2330] hover:bg-[#262E3F] border border-[#E8E2D5]/15 hover:border-[#C9A96E] rounded-xs text-left cursor-pointer space-y-1"
                        >
                          <div className="text-xs font-bold text-[#E2C896]">{opt.label}</div>
                          <div className="text-[11px] text-[#BDB5A5]">{opt.detail}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#A8A090]">
                    点击右侧「登台开启身法试炼」，依据五重暗流与罡风前兆择机应对。切换【身法流】或穿戴高闪避/移速装备可显著增强容错与初始稳定度。
                  </p>
                )}
                {trial?.lastLog && (
                  <div className="text-[11px] text-[#9A9386] border-t border-[#E8E2D5]/8 pt-2">
                    最近试炼记录：{trial.lastLog}
                  </div>
                )}
              </section>
            );
          })()}

          {/* Interactive Puzzle Workbench (when active) */}
          {activePuzzle && activePuzzleProg && (
            <section
              data-testid="puzzle-workbench"
              className="p-5 bg-[#171C26] border border-[#C9A96E]/45 rounded-xs space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 bg-[#C9A96E]/20 text-[#E2C896] rounded-xs">
                      {PUZZLE_TYPE_LABELS[activePuzzle.type]}
                    </span>
                    <span className="font-num text-[#8E8677]">
                      阶段：{Math.min(activePuzzleProg.currentStage + (activePuzzleProg.solved ? 0 : 1), activePuzzle.stages.length)} / {activePuzzle.stages.length}
                    </span>
                    <span className="font-num text-[#8E8677]">
                      尝试次数：{activePuzzleProg.attempts}
                    </span>
                  </div>
                  <h3 className="font-serif-title text-lg font-bold text-[#F5EFE3] mt-1">
                    {activePuzzle.title}
                  </h3>
                  <p className="text-xs text-[#BDB5A5] mt-1 leading-relaxed">
                    {activePuzzle.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActivePuzzleId(null)}
                  className="px-2.5 py-1 text-xs border border-[#E8E2D5]/15 text-[#A8A090] hover:text-[#F5EFE3] rounded-xs cursor-pointer"
                >
                  收起谜题
                </button>
              </div>

              {/* Clue Notes */}
              <div className="p-3 bg-[#11151C] border border-[#E8E2D5]/8 rounded-xs space-y-1.5">
                <div className="text-[11px] font-semibold text-[#C9A96E]">
                  现场线索与古纹提示（已自动收入探索日志）
                </div>
                {activePuzzle.clueNotes.map((note, idx) => (
                  <div key={idx} className="text-xs text-[#D6CEBE] leading-relaxed">
                    · {note}
                  </div>
                ))}
              </div>

              {activePuzzleProg.solved ? (
                <div className="p-4 bg-[#4C9A7A]/12 border border-[#4C9A7A]/40 rounded-xs text-xs text-[#9AD9BC]">
                  此古迹谜题已彻底破解{activePuzzleProg.perfectClear ? '（无提示完美解谜）' : ''}！机关禁制已平稳开启。
                </div>
              ) : (
                activeStage && (
                  <div className="space-y-4">
                    <div className="text-xs font-semibold text-[#F5EFE3]">
                      {activeStage.prompt}
                    </div>
                    {activeStage.evidenceNote && (
                      <div className="text-[11px] text-[#BDB5A5] bg-[#12161E] px-3 py-2 border border-[#E8E2D5]/10 rounded-xs">
                        {activeStage.evidenceNote}
                      </div>
                    )}
                    {VOLUME12_C03_PUZZLE_MAP[activePuzzle.id]?.optionalPrepMitigation && (
                      <div className="text-[11px] text-[#E2C896] bg-[#1A1E28] px-3 py-1.5 border border-[#C9A96E]/25 rounded-xs">
                        可选战前准备：{VOLUME12_C03_PUZZLE_MAP[activePuzzle.id].optionalPrepMitigation!.label}（实战削弱已在 IMPL-B 启用，解谜记录独立保存）
                      </div>
                    )}
                    {VOLUME12_C04_PUZZLE_MAP[activePuzzle.id] && (
                      <div className="text-[11px] text-[#E2C896] bg-[#1A1E28] px-3 py-1.5 border border-[#C9A96E]/25 rounded-xs">
                        核心机关：{VOLUME12_C04_PUZZLE_MAP[activePuzzle.id].key} · {VOLUME12_C04_PUZZLE_MAP[activePuzzle.id].preservesLegacyHostReward ? '保留宿主节点原权威奖励，可独立补完' : VOLUME12_C04_PUZZLE_MAP[activePuzzle.id].rewardMode === 'independent' ? '独立结算奖励机关' : '宿主节点合并结算'}（战前准备旗标实时记录，实战削弱已启用）
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeStage.options.map((opt) => {
                        const seqIndex = selectedOptionIds.indexOf(opt.id);
                        const isPicked = seqIndex >= 0;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleToggleOption(opt.id)}
                            className={`p-3 rounded-xs border text-left transition-colors cursor-pointer ${
                              isPicked
                                ? 'bg-[#C9A96E]/18 border-[#C9A96E] text-[#F5EFE3]'
                                : 'bg-[#1D2330] border-[#E8E2D5]/10 text-[#D6CEBE] hover:border-[#C9A96E]/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold">{opt.label}</span>
                              {isPicked && (
                                <span className="font-num text-[11px] px-1.5 py-0.5 bg-[#C9A96E] text-[#111317] font-bold rounded-xs">
                                  {activeStage.mode === 'sequence' ? `第${seqIndex + 1}步` : '已选'}
                                </span>
                              )}
                            </div>
                            {opt.detail && (
                              <div className="text-[11px] text-[#9A9386] mt-1">{opt.detail}</div>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handlePuzzleSubmit}
                          disabled={selectedOptionIds.length === 0}
                          className="px-4 py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer"
                        >
                          提交解法
                        </button>
                        {selectedOptionIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedOptionIds([])}
                            className="px-3 py-2 text-xs border border-[#E8E2D5]/15 text-[#A8A090] hover:text-[#F5EFE3] rounded-xs cursor-pointer"
                          >
                            重置选择
                          </button>
                        )}
                      </div>
                      <span className="text-[11px] text-[#8E8677]">
                        容错保障：答错绝不毁坏机关，可无限次安全重试。
                      </span>
                    </div>

                    {/* 3-Tier Progressive Hint System */}
                    <div className="p-3.5 bg-[#12161E] border border-[#E8E2D5]/8 rounded-xs space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#D6CEBE]">
                          三级渐进提示（仅影响无提示完美额外铜钱奖励，绝不卡主线）
                        </span>
                        <div className="flex gap-1.5">
                          {([1, 2, 3] as const).map((tier) => {
                            const unlocked = activePuzzleProg.hintsUnlocked >= tier;
                            const canUnlock = tier === 1 || activePuzzleProg.hintsUnlocked >= tier - 1;
                            return (
                              <button
                                key={tier}
                                type="button"
                                disabled={!canUnlock && !unlocked}
                                onClick={() => handleHintClick(tier)}
                                className={`px-2.5 py-1 text-[11px] rounded-xs border cursor-pointer transition-colors ${
                                  unlocked
                                    ? 'bg-[#4C9A7A]/18 border-[#4C9A7A]/45 text-[#7EC8A7]'
                                    : canUnlock
                                      ? 'bg-[#1D2330] border-[#C9A96E]/35 text-[#E2C896] hover:bg-[#C9A96E]/15'
                                      : 'bg-[#151921] border-[#E8E2D5]/8 text-[#635E55] cursor-not-allowed'
                                }`}
                              >
                                {tier === 1
                                  ? '一级方向提示'
                                  : tier === 2
                                    ? '二级规则提示'
                                    : '三级解法提示'}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {activePuzzleProg.hintsUnlocked > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {activePuzzle.hints
                            .slice(0, activePuzzleProg.hintsUnlocked)
                            .map((h, i) => (
                              <div
                                key={i}
                                className="text-xs text-[#E2C896] bg-[#1A1F29] px-3 py-2 rounded-xs"
                              >
                                <strong className="mr-1.5">提示 {i + 1}：</strong>
                                {h}
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}
            </section>
          )}

          {soulQuest && isMapUnlocked && (
            <section className="border border-[#C9A96E]/30 bg-[#151921] p-4 space-y-2 text-xs text-[#BDB5A5]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif-title text-[#E2C896]">{sideChannelLabel}支线 · {soulQuest.title}</h3>
                <span>{sideChannelLabel}遗物 {soulRelics.length}/3</span>
              </div>
              <p>{soulQuest.description}</p>
              {soulStatus === 'claimed' ? <span className="text-[#7EC8A7]">已领取 · {state.volume12?.xiiCollectionAchievements?.[sideCollectionId]?.rewarded ? `${sideChannelLabel}收藏奖励已到账` : '遗物已收录'}</span>
                : soulStatus === 'completed' ? <button type="button" className="text-[#E2C896] underline" onClick={() => onClaimQuest?.(soulQuest.id)}>领取支线奖励</button>
                : soulStatus === 'active' ? <span>已接取 · 依次完成下方支线调查</span>
                : canAcceptQuest(state, soulQuest.id) ? <button type="button" className="text-[#E2C896] underline" onClick={() => onAcceptQuest?.(soulQuest.id)}>接取支线</button>
                : <span>先完成本图主线观测，再调查支线起点。</span>}
            </section>
          )}
          {c03ChapterMeta && isMapUnlocked && (() => {
            const c03PendingOverview = getV12C03PendingEntitlementsOverview(state);
            const c03L2Held = getItemCount(state, 'mat_v12_primordial_l2_sample');
            return (
            <section
              data-testid={`c03-chapter-banner-${c03ChapterMeta.mapId}`}
              className="border border-[#C9A96E]/35 bg-[#151921] p-4 rounded-xs space-y-3 text-xs text-[#BDB5A5]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-[#C9A96E] tracking-wider">外围篇章</span>
                  <h3 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                    {c03ChapterMeta.chapterTitle}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-num text-[11px] text-[#8E8677]">
                  <span className="px-2 py-0.5 bg-[#12161E] border border-[#E8E2D5]/10 rounded-xs text-[#E2C896]">
                    L2 样本持有：{c03L2Held} / 199
                  </span>
                  <span>
                    章节节点：{activeSummary.mainDone + activeSummary.sideDone + activeSummary.hiddenDone}/{activeSummary.mainTotal + activeSummary.sideTotal + activeSummary.hiddenTotal + activeSummary.repeatableTotal}（主线 {activeSummary.mainDone}/{activeSummary.mainTotal} · 支线 {activeSummary.sideDone}/{activeSummary.sideTotal} · 隐藏 {activeSummary.hiddenDone}/{activeSummary.hiddenTotal} · 重复 {activeSummary.repeatableTotal}）
                  </span>
                </div>
              </div>

              {c03PendingOverview.hasPendingClaims && (
                <div className="p-2.5 bg-[#19221C] border border-[#4C9A7A]/40 rounded-xs flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#7EC8A7]">
                    存在合法待补领权益：
                    {c03PendingOverview.totalPendingL2Qty > 0
                      ? ` 原初 L2 样本×${c03PendingOverview.totalPendingL2Qty}`
                      : ''}
                    {c03PendingOverview.pendingRelicSources.length > 0
                      ? ` 收藏遗物×${c03PendingOverview.pendingRelicSources.length}`
                      : ''}
                  </span>
                  {onClaimC03Pending && (
                    <button
                      type="button"
                      data-testid="exploration-c03-claim-pending-btn"
                      onClick={() => onClaimC03Pending()}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-[#4C9A7A] text-[#0D1114] rounded-xs cursor-pointer"
                    >
                      补领延迟权益
                    </button>
                  )}
                </div>
              )}

              {c03ChapterMeta.mapId === 'xii_m14_ominous_infection_plain' && (() => {
                const p05Id = 'puz_v12_m14_primordial_isolation_array';
                const p05 = VOLUME12_C03_PUZZLE_MAP[p05Id];
                const p05Solved = Boolean(exp.puzzles[p05Id]?.solved);
                const p05Ready = p05?.requiredNodes.every((nid) => exp.completedNodes.includes(nid)) ?? false;
                return (
                  <div className="p-3 bg-[#12161E] border border-[#C9A96E]/30 rounded-xs flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[#E2C896]">
                        {p05.key} · {p05.name}（独立结算机关 · 不影响旧节点 14-02）
                      </div>
                      <div className="text-[11px] text-[#9A9386]">
                        {p05Solved
                          ? '已破解并独立结算 2,000,000 铜钱与原初材料。'
                          : p05Ready
                            ? '前置已满足，可独立开启 4 阶段法阵推演。'
                            : '需先完成前置探索【侵染外边界碑】后开启。'}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid="open-puzzle-p05"
                      disabled={!p05Ready && !p05Solved}
                      onClick={() => {
                        setActivePuzzleId(p05Id);
                        setSelectedOptionIds([]);
                        setFeedback(null);
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer"
                    >
                      {p05Solved ? '查看 P05 法阵' : '开启 P05 法阵'}
                    </button>
                  </div>
                );
              })()}

              {c03MapSideQuests.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#C9A96E] font-semibold">本图独立支线（与主线解耦）</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {c03MapSideQuests.map((sq) => {
                      const qStatus = state.quests[sq.questId]?.status;
                      const relicCollected = Boolean(state.volume12?.c03Relics?.[sq.rewards.relicId]);
                      const canAcc = !qStatus && canAcceptQuest(state, sq.questId);
                      return (
                        <div
                          key={sq.questId}
                          data-testid={`c03-side-quest-${sq.questId}`}
                          className="p-2.5 bg-[#12161E] border border-[#E8E2D5]/10 rounded-xs flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-semibold text-[#F5EFE3]">
                              {sq.key} · {sq.title}
                            </div>
                            <div className="text-[11px] text-[#8E8677]">
                              {qStatus === 'claimed'
                                ? relicCollected
                                  ? `已领取 · 已收录遗物【${sq.rewards.relicName}】`
                                  : `已领取 · 遗物【${sq.rewards.relicName}】可补领`
                                : qStatus === 'completed'
                                  ? '目标已完成，可领奖'
                                  : qStatus === 'active'
                                    ? '支线进行中'
                                    : canAcc
                                      ? '可接取独立支线'
                                      : '需完成本图前置支线探索后接取'}
                            </div>
                          </div>
                          {qStatus === 'completed' && onClaimQuest && (
                            <button
                              type="button"
                              onClick={() => onClaimQuest(sq.questId)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-[#4C9A7A] text-[#0D1114] rounded-xs cursor-pointer shrink-0"
                            >
                              领奖
                            </button>
                          )}
                          {canAcc && onAcceptQuest && (
                            <button
                              type="button"
                              onClick={() => onAcceptQuest(sq.questId)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-[#C9A96E] text-[#111317] rounded-xs cursor-pointer shrink-0"
                            >
                              接取
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {(state.volume12?.c03PrepFlags?.length ?? 0) > 0 && (
                <div className="text-[11px] text-[#7EC8A7]">
                  已取得外围战前准备旗标：{state.volume12!.c03PrepFlags!.length} 项（实战削弱已在 IMPL-B 启用）
                </div>
              )}
            </section>
            );
          })()}
          {c04ChapterMeta && isMapUnlocked && (() => {
            const c04PendingOverview = getV12C04PendingEntitlementsOverview(state);
            const c04L2Held = getItemCount(state, 'mat_v12_primordial_l2_sample');
            return (
            <section
              data-testid={`c04-chapter-banner-${c04ChapterMeta.mapId}`}
              className="border border-[#C9A96E]/35 bg-[#151921] p-4 rounded-xs space-y-3 text-xs text-[#BDB5A5]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-[#C9A96E] tracking-wider">核心篇章 · {c04ChapterMeta.mapCode}</span>
                  <h3 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                    {c04ChapterMeta.chapterTitle}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-num text-[11px] text-[#8E8677]">
                  <span className="px-2 py-0.5 bg-[#12161E] border border-[#E8E2D5]/10 rounded-xs text-[#E2C896]">
                    L2 样本持有：{c04L2Held} / 199
                  </span>
                  <span>
                    章节节点：{activeSummary.mainDone + activeSummary.sideDone + activeSummary.hiddenDone}/{activeSummary.mainTotal + activeSummary.sideTotal + activeSummary.hiddenTotal + activeSummary.repeatableTotal}（主线 {activeSummary.mainDone}/{activeSummary.mainTotal} · 支线 {activeSummary.sideDone}/{activeSummary.sideTotal} · 隐藏 {activeSummary.hiddenDone}/{activeSummary.hiddenTotal} · 重复 {activeSummary.repeatableTotal}）
                  </span>
                </div>
              </div>

              {c04PendingOverview.hasPendingClaims && (
                <div className="p-2.5 bg-[#19221C] border border-[#4C9A7A]/40 rounded-xs flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#7EC8A7]">
                    存在合法待补领核心权益：
                    {c04PendingOverview.totalPendingL2Qty > 0
                      ? ` 原初 L2 样本×${c04PendingOverview.totalPendingL2Qty}`
                      : ''}
                    {c04PendingOverview.pendingRelicItems.length > 0
                      ? ` 核心收藏遗物×${c04PendingOverview.pendingRelicItems.length}`
                      : ''}
                  </span>
                  {onClaimC04Pending && (
                    <button
                      type="button"
                      data-testid="exploration-c04-claim-pending-btn"
                      onClick={() => onClaimC04Pending()}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-[#4C9A7A] text-[#0D1114] rounded-xs cursor-pointer"
                    >
                      补领核心延迟权益
                    </button>
                  )}
                </div>
              )}

              {c04MapPuzzles.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#C9A96E] font-semibold">本图机关推演</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {c04MapPuzzles.map((puz) => {
                      const pState = getV12C04PuzzleState(state, puz.puzzleId);
                      const pReady = Boolean(puz.requiredNodeId && exp.completedNodes.includes(puz.requiredNodeId));
                      return (
                        <div
                          key={puz.puzzleId}
                          data-testid={`c04-puzzle-card-${puz.puzzleId}`}
                          className="p-2.5 bg-[#12161E] border border-[#C9A96E]/25 rounded-xs flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-semibold text-[#E2C896]">
                              {puz.key} · {puz.title}
                              {puz.rewardMode === 'independent' ? '（独立结算）' : puz.preservesLegacyHostReward ? '（保留宿主原奖）' : ''}
                            </div>
                            <div className="text-[11px] text-[#9A9386] font-num">
                              阶段：{pState.completedStagesCount}/{pState.stagesCount} · {pState.solved ? '已破解' : pReady ? '可开启推演' : `需先完成前置 ${puz.requiredDisplayIndex}`}
                            </div>
                          </div>
                          <button
                            type="button"
                            data-testid={`open-puzzle-${puz.puzzleId}`}
                            disabled={!pReady && !pState.solved}
                            onClick={() => {
                              setActivePuzzleId(puz.puzzleId);
                              setSelectedOptionIds([]);
                              setFeedback(null);
                            }}
                            className="px-2.5 py-1 text-[11px] font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer shrink-0"
                          >
                            {pState.solved ? `查看 ${puz.key}` : `开启 ${puz.key}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {c04MapSideQuests.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#C9A96E] font-semibold">本图独立支线（与主线及权限解耦）</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {c04MapSideQuests.map((sq) => {
                      const qStatus = state.quests[sq.questId]?.status;
                      const relicCollected = Boolean(state.volume12?.c04Relics?.[sq.rewards.relicId]);
                      const canAcc = !qStatus && canAcceptQuest(state, sq.questId);
                      return (
                        <div
                          key={sq.questId}
                          data-testid={`c04-side-quest-${sq.questId}`}
                          className="p-2.5 bg-[#12161E] border border-[#E8E2D5]/10 rounded-xs flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-semibold text-[#F5EFE3]">
                              {sq.key} · {sq.title}
                            </div>
                            <div className="text-[11px] text-[#8E8677]">
                              {qStatus === 'claimed'
                                ? relicCollected
                                  ? `已领取 · 已收录遗物【${sq.rewards.relicName}】`
                                  : `已领取 · 遗物【${sq.rewards.relicName}】可补领`
                                : qStatus === 'completed'
                                  ? '目标已完成，可领奖'
                                  : qStatus === 'active'
                                    ? '支线进行中'
                                    : canAcc
                                      ? '可接取独立支线'
                                      : '权能或地图解锁条件未满足'}
                            </div>
                          </div>
                          {qStatus === 'completed' && onClaimQuest && (
                            <button
                              type="button"
                              onClick={() => onClaimQuest(sq.questId)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-[#4C9A7A] text-[#0D1114] rounded-xs cursor-pointer shrink-0"
                            >
                              领奖
                            </button>
                          )}
                          {canAcc && onAcceptQuest && (
                            <button
                              type="button"
                              onClick={() => onAcceptQuest(sq.questId)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-[#C9A96E] text-[#111317] rounded-xs cursor-pointer shrink-0"
                            >
                              接取
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {(state.volume12?.c04PrepFlags?.length ?? 0) > 0 && (
                <div className="text-[11px] text-[#7EC8A7]">
                  已取得核心战前准备旗标：{state.volume12!.c04PrepFlags!.length} 项（实战削弱已启用）
                </div>
              )}
            </section>
            );
          })()}
          {/* Exploration Nodes Grouped by A / B / C / D */}
          <div className="space-y-5">
            {CATEGORY_META.map((cat) => {
              const catNodes = activeNodes.filter((n) => n.category === cat.id);
              if (catNodes.length === 0) return null;

              // Strict A+B Gate + Cross-Map Chain Concealment for C-class hidden nodes
              const hiddenSplit =
                cat.id === 'hidden'
                  ? catNodes.reduce<{
                      revealed: typeof catNodes;
                      sealed: { node: (typeof catNodes)[number]; reason: string }[];
                    }>(
                      (acc, n) => {
                        const rev = isHiddenNodeRevealed(state, n);
                        if (rev.revealed) acc.revealed.push(n);
                        else acc.sealed.push({ node: n, reason: rev.lockReason ?? '尚未满足隐藏条件' });
                        return acc;
                      },
                      { revealed: [], sealed: [] }
                    )
                  : null;

              const renderNodes = hiddenSplit ? hiddenSplit.revealed : catNodes;

              return (
                <section
                  key={cat.id}
                  data-testid={`exploration-category-${cat.id}`}
                  className={`p-4 bg-[#151921] border ${cat.borderClass} rounded-xs space-y-3`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 text-[11px] rounded-xs font-semibold ${cat.badgeClass}`}>
                        {cat.badge}
                      </span>
                      <h3 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                        {cat.label}
                      </h3>
                    </div>
                    <span className="text-[11px] text-[#8E8677]">
                      {soulQuest ? ({
                        main: '按本篇任务推进观测与破阵。',
                        side: '调查线索后可接取独立支线，收集魂河遗物。',
                        hidden: '完成对应调查即可发现，无需清空支线。',
                        repeatable: '采集完成后单独冷却，离线不会自动重开。',
                      })[cat.id] : cat.id === 'hidden'
                        ? '需先完成本区全部 A 类主线与 B 类支线方可感应入口，且跨图隐藏一环扣一环'
                        : cat.note}
                    </span>
                  </div>

                  {/* Concealed Mystery Banner if all C-class hidden entries are still locked */}
                  {hiddenSplit && hiddenSplit.revealed.length === 0 ? (
                    <div
                      data-testid="hidden-locked-veil"
                      className="p-4 bg-[#12151E] border border-dashed border-[#9E7AC4]/40 rounded-xs space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-serif-title font-bold text-[#C8A6F0]">
                          ？？？（隐藏机缘入口尚隐于迷雾之中）
                        </span>
                        <span className="font-num text-[11px] text-[#A8A090]">
                          A类主线 {activeSummary.mainDone}/{activeSummary.mainTotal} · B类支线 {activeSummary.sideDone}/{activeSummary.sideTotal}
                        </span>
                      </div>
                      <p className="text-xs text-[#9A9386] leading-relaxed">
                        {hiddenSplit.sealed[0]?.reason ??
                          '需完成本区全部 A 类主线与 B 类支线探索，方可感应隐藏古迹入口。'}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {renderNodes.map((node) => {
                        const done = exp.completedNodes.includes(node.id);
                        const basePrereq = isNodePrereqMet(state, node, {
                          ignoreItemsAndKills: true,
                          ignoreOnMap: true,
                        });
                        const fullPrereq = isNodePrereqMet(state, node, { ignoreOnMap: true });
                        const unmetPrereqDest =
                          !done && !basePrereq.ok
                            ? resolveNodeFirstPrereqDestination(state, node)
                            : null;
                        const linkedPuzzle = node.puzzleId
                          ? resolveExplorationPuzzle(node.puzzleId)
                          : undefined;
                        const puzzleSolved = node.puzzleId
                          ? Boolean(exp.puzzles[node.puzzleId]?.solved)
                          : false;
                        const c03NodeSpec = VOLUME12_C03_NODE_MAP[node.id];
                        const isContinuousL2Node = VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(node.id);
                        const isDelayedL2Node =
                          isContinuousL2Node && !isV12C03StageActivatedInBuild('IMPL-C');
                        const c04NodeSpec = VOLUME12_C04_NODE_MAP[node.id];
                        const c04HasL2 = Boolean(
                          c04NodeSpec &&
                            c04NodeSpec.oneTimeRewards.items.some(
                              (it) => it.itemId === 'mat_v12_primordial_l2_sample' && it.qty > 0
                            )
                        );
                        const c04HasDeferredL2 =
                          c04HasL2 && !isV12C04StageActivatedInBuild('IMPL-C');
                        const prepLabel =
                          c03NodeSpec?.mechanismPrep?.flag &&
                          (state.lore?.plotFlags ?? []).includes(c03NodeSpec.mechanismPrep.flag)
                            ? c03NodeSpec.mechanismPrep.flag
                            : null;

                        const activeTimer = exp.activeTimers?.[node.id];
                        const timerRem = activeTimer
                          ? Math.max(0, activeTimer.durationSec - activeTimer.elapsedSec)
                          : 0;
                        const timerPct = activeTimer
                          ? Math.min(100, (activeTimer.elapsedSec / Math.max(1, activeTimer.durationSec)) * 100)
                          : 0;

                        const rStatus =
                          node.actionType === 'repeatable_patrol' || (node.repeatable && !node.repeatRewards)
                            ? getRepeatableNodeStatus(state, node.id, nowMs)
                            : null;

                        const cooldown = Math.max(0, Math.ceil(((exp.repeatableCooldowns?.[node.id] ?? 0) - nowMs) / 1000));
                        const grantCfg = node.npcDialogue?.grantItemBeforeComplete;
                        const hasGrantItem = grantCfg
                          ? getItemCount(state, grantCfg.itemId) >= grantCfg.count
                          : true;
                        const targetNpcName = node.targetNpcId
                          ? (NPCS[node.targetNpcId]?.name ?? node.targetNpcId)
                          : undefined;
                        const giverNpcName = grantCfg
                          ? (NPCS[grantCfg.giverNpcId]?.name ?? grantCfg.giverNpcId)
                          : undefined;

                        const sparMobId =
                          node.actionType === 'sparring_combat'
                            ? node.requiredKills?.monsterId
                            : undefined;
                        const sparDefeated = sparMobId
                          ? (state.codex.monsters[sparMobId] ?? 0) >=
                              (node.requiredKills?.count ?? 1) ||
                            state.defeatedBosses.includes(sparMobId)
                          : false;

                        return (
                          <div
                            key={node.id}
                            data-testid={`exploration-node-${node.id}`}
                            className={`p-3.5 rounded-xs border flex flex-col justify-between gap-3 ${
                              done && !node.repeatable
                                ? 'bg-[#171E23] border-[#4C9A7A]/35'
                                : basePrereq.ok
                                  ? 'bg-[#1A1F29] border-[#E8E2D5]/10'
                                  : 'bg-[#13161D] border-[#E8E2D5]/6 opacity-75'
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="space-y-0.5">
                                  <div className="text-sm font-bold text-[#F5EFE3]">{node.title}</div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {c04NodeSpec && (
                                      <span className="inline-block text-[10px] font-num px-1.5 py-0.5 rounded-xs bg-[#1E232E] text-[#E2C896] border border-[#C9A96E]/25">
                                        {c04NodeSpec.displayIndex}
                                      </span>
                                    )}
                                    {node.actionType && (
                                      <span className="inline-block text-[10px] px-1.5 py-0.5 rounded-xs bg-[#222834] text-[#BDB5A5] border border-[#E8E2D5]/10">
                                        {ACTION_TYPE_LABELS[node.actionType]}
                                      </span>
                                    )}
                                    {typeof node.observationDurationSec === 'number' && (
                                      <span className="inline-block text-[10px] font-num px-1.5 py-0.5 rounded-xs bg-[#1E232E] text-[#A8A090] border border-[#E8E2D5]/10">
                                        耗时 {formatObservationDuration(node.observationDurationSec)}
                                      </span>
                                    )}
                                    {isDelayedL2Node && (
                                      <span className="inline-block text-[10px] px-1.5 py-0.5 rounded-xs bg-[#2A2018] text-[#E2C896] border border-[#C9A96E]/35">
                                        L2持续产出 · 待 IMPL-C 开放
                                      </span>
                                    )}
                                    {c04HasL2 && (
                                      <span className="inline-block text-[10px] px-1.5 py-0.5 rounded-xs bg-[#1C2722] text-[#7EC8A7] border border-[#4C9A7A]/35">
                                        {c04HasDeferredL2 ? '含 L2 样本×1（IMPL-C 补发）' : '含原初 L2 样本×1'}
                                      </span>
                                    )}
                                    {prepLabel && (
                                      <span className="inline-block text-[10px] px-1.5 py-0.5 rounded-xs bg-[#1C2722] text-[#7EC8A7] border border-[#4C9A7A]/35">
                                        战前准备已取得
                                      </span>
                                    )}
                                    {node.isOriginalExtension && (
                                      <span
                                        data-testid="original-extension-badge"
                                        className="inline-block text-[10px] px-1.5 py-0.5 rounded-xs bg-[#1C2722] text-[#7EC8A7] border border-[#4C9A7A]/35"
                                      >
                                        [游戏原创扩展]
                                      </span>
                                    )}
                                  </div>
                                </div>
                                {done && !node.repeatable ? (
                                  <span className="text-[11px] text-[#7EC8A7] shrink-0">已完成</span>
                                ) : activeTimer ? (
                                  <span className="text-[11px] font-num text-[#7EC8A7] shrink-0">
                                    观摩中 {formatCountdownMmSs(timerRem)}
                                  </span>
                                ) : linkedPuzzle ? (
                                  <span className="text-[11px] text-[#E2C896] shrink-0">
                                    {puzzleSolved ? '谜题已解' : '含多阶解谜'}
                                  </span>
                                ) : null}
                              </div>

                              <p className="text-xs text-[#BDB5A5] leading-relaxed">
                                {done && !node.repeatable ? node.narrative : node.summary}
                              </p>

                              {/* Interactive gameplay step progress details */}
                              {!done && node.actionType === 'npc_item_ritual' && grantCfg && (
                                <div className="text-[11px] p-2 bg-[#141923] border border-[#C9A96E]/25 rounded-xs text-[#E2C896] space-y-0.5">
                                  {!hasGrantItem ? (
                                    <div>
                                      步骤 1/2：前往【{activeMap.name}】与【{giverNpcName}】对话，请领特殊道具【{getDisplayItem(state, grantCfg.itemId)?.name ?? grantCfg.itemId}】
                                    </div>
                                  ) : (
                                    <div className="text-[#7EC8A7]">
                                      步骤 2/2：已获【{getDisplayItem(state, grantCfg.itemId)?.name ?? grantCfg.itemId}】，前往【{activeMap.name}】点击【{targetNpcName}】触发特殊对话！
                                    </div>
                                  )}
                                </div>
                              )}

                              {!done && node.actionType === 'npc_dialogue' && targetNpcName && (
                                <div className="text-[11px] text-[#E2C896]">
                                  完成方式：切换至【{activeMap.name}】地图，点击【{targetNpcName}】进行对话。
                                </div>
                              )}

                              {!done && node.actionType === 'sparring_combat' && (
                                <div className="text-[11px] p-2 bg-[#221618] border border-[#B84A39]/40 rounded-xs text-[#F0A498]">
                                  {sparDefeated
                                    ? '已击败少年石昊！可前往石村或直接领取切磋赠礼。'
                                    : '极难切磋警告：对手实力远超同阶首领十倍以上（HP 28万 / 攻 9,200 / 防 5,000），需战胜利后方可完成！'}
                                </div>
                              )}

                              {!done && node.requiredItems && node.requiredItems.length > 0 && node.actionType !== 'npc_item_ritual' && (
                                <div className="flex flex-wrap gap-1.5 text-[11px] font-num">
                                  {node.requiredItems.map((req) => {
                                    const owned = getItemCount(state, req.itemId);
                                    const enough = owned >= req.count;
                                    const name = getDisplayItem(state, req.itemId)?.name ?? req.itemId;
                                    return (
                                      <span
                                        key={req.itemId}
                                        className={`px-2 py-0.5 rounded-xs border ${
                                          enough
                                            ? 'bg-[#4C9A7A]/15 border-[#4C9A7A]/40 text-[#7EC8A7]'
                                            : 'bg-[#201A17] border-[#C9A96E]/30 text-[#E2C896]'
                                        }`}
                                      >
                                        {name} {owned}/{req.count}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}

                              {!done && activeTimer && (
                                <div className="space-y-1 p-2 bg-[#131C1B] border border-[#4C9A7A]/35 rounded-xs">
                                  <div className="flex justify-between text-[11px] font-num text-[#7EC8A7]">
                                    <span>洗礼观摩倒计时（到期自动完成）</span>
                                    <span>剩余 {formatCountdownMmSs(timerRem)}</span>
                                  </div>
                                  <div className="h-1.5 bg-[#0F1218] rounded-xs overflow-hidden">
                                    <div
                                      className="h-full bg-[#4C9A7A] transition-all"
                                      style={{ width: `${timerPct}%` }}
                                    />
                                  </div>
                                </div>
                              )}

                              {rStatus && (
                                <div className="text-[11px] font-num p-2 bg-[#141A24] border border-[#5B8FD6]/30 rounded-xs text-[#A9C9F5]">
                                  {rStatus.phase === 'cooldown' ? (
                                    <span>
                                      本轮已完成 · 冷却倒计时：{formatCountdownMmSs(rStatus.cooldownRemainingSec)}
                                    </span>
                                  ) : rStatus.phase === 'in_progress' ? (
                                    <span>
                                      巡查进行中：需击败【{rStatus.monsterName}】 {rStatus.currentRoundKills}/{rStatus.requiredKills}
                                    </span>
                                  ) : rStatus.phase === 'claimable' ? (
                                    <span className="text-[#7EC8A7]">
                                      本轮讨伐已达标（{rStatus.currentRoundKills}/{rStatus.requiredKills}），可交付领奖！
                                    </span>
                                  ) : rStatus.phase === 'ready' ? (
                                    <span>
                                      目标：接取后击败 {rStatus.requiredKills} 只【{rStatus.monsterName}】（完成后冷却 {Math.round((node.cooldownSec ?? 1800) / 60)} 分钟）
                                    </span>
                                  ) : (
                                    <span className="text-[#E07A68]">{rStatus.lockReason}</span>
                                  )}
                                </div>
                              )}

                              {!basePrereq.ok && !done && (
                                <div className="text-[11px] text-[#E07A68] flex flex-wrap items-center justify-between gap-2">
                                  <span>前置未满足：{basePrereq.missingReasons[0]}</span>
                                  {unmetPrereqDest && (
                                    <button
                                      type="button"
                                      data-testid={`exploration-node-goto-${node.id}`}
                                      onClick={() => handlePrereqDestination(unmetPrereqDest)}
                                      className="px-2.5 py-0.5 text-[11px] font-semibold rounded-xs bg-[#C9A96E]/20 hover:bg-[#C9A96E] hover:text-[#111317] text-[#E2C896] border border-[#C9A96E]/45 cursor-pointer whitespace-nowrap"
                                    >
                                      {unmetPrereqDest.label}
                                    </button>
                                  )}
                                </div>
                              )}
                              {basePrereq.ok && !fullPrereq.ok && !done && node.actionType === 'combat_clear' && (
                                <div className="text-[11px] text-[#E2C896]">
                                  进度提示：{fullPrereq.missingReasons[0]}
                                </div>
                              )}

                              {/* Reward preview */}
                              <div className="text-[11px] text-[#8E8677] font-num">
                                {node.repeatRewards ? '首次奖励 · ' : '奖励：'}
                                {[
                                  node.rewards.copper ? `铜钱+${node.rewards.copper}` : '',
                                  node.rewards.randomStatBonusPct && !node.skipV12StatSnapshotBonus
                                    ? `随机属性+${Math.round(node.rewards.randomStatBonusPct * 100)}%（当前人物ATK/DEF/HP 3选1）`
                                    : '',
                                  node.rewards.cultivationXp
                                    ? node.rewards.randomStatBonusPct && !node.skipV12StatSnapshotBonus
                                      ? `少量修为+${formatCompactCn(node.rewards.cultivationXp)}`
                                      : `修为+${node.rewards.cultivationXp}`
                                    : '',
                                  node.rewards.spiritStones
                                    ? `灵石+${node.rewards.spiritStones}`
                                    : '',
                                  ...(node.rewards.items ?? []).map(
                                    (it) =>
                                      `${getDisplayItem(state, it.itemId)?.name ?? it.itemId}×${it.count}`
                                  ),
                                ]
                                  .filter(Boolean)
                                  .join(' · ') || '剧情推进'}
                                {node.repeatRewards && (
                                  <div className="mt-1 text-[#7EC8A7]">
                                    重复采集 · 铜钱+{node.repeatRewards.copper}
                                    {node.repeatRewards.items.map(item => (
                                      <span key={item.itemId}> · {getDisplayItem(state,item.itemId)?.name ?? item.itemId}
                                        ×{Array.isArray(item.count) ? item.count.join('–') : item.count}
                                        {item.chance !== undefined && `（${Math.round(item.chance*100)}%）`}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Action Buttons tailored to each gameplay type */}
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              {linkedPuzzle && (
                                <button
                                  type="button"
                                  disabled={!fullPrereq.ok && !done}
                                  onClick={() => handleOpenPuzzle(linkedPuzzle.id)}
                                  className="px-3 py-1.5 text-xs border border-[#C9A96E]/45 text-[#E2C896] hover:bg-[#C9A96E]/15 disabled:opacity-40 rounded-xs cursor-pointer"
                                >
                                  {puzzleSolved ? '查看谜题记录' : '展开古迹解谜'}
                                </button>
                              )}

                              {!done && basePrereq.ok && !isMapUnlocked && node.mapId !== XI_M17_MAP_ID && (
                                <button
                                  type="button"
                                  data-testid={`exploration-node-goto-${node.id}`}
                                  onClick={() => onNavigateToMap(node.mapId)}
                                  className="px-3 py-1.5 text-xs font-semibold border border-[#C9A96E]/45 text-[#E2C896] hover:bg-[#C9A96E]/15 rounded-xs cursor-pointer"
                                >
                                  前往世界地图
                                </button>
                              )}

                              {!done && node.encounterReplies && Object.keys(node.encounterReplies).map(reply => (
                                <button key={reply} type="button" disabled={!fullPrereq.ok || !isMapUnlocked}
                                  onClick={() => {
                                    const res = onInvestigateNode(node.id, reply);
                                    setFeedback({ ok: res.ok, text: res.message });
                                  }}
                                  className="px-3 py-1.5 text-xs border border-[#C9A96E]/50 text-[#E2C896] hover:bg-[#C9A96E]/15 disabled:opacity-40">
                                  {reply}
                                </button>
                              ))}
                              {!done && !node.encounterReplies && (node.actionType === 'npc_dialogue' || node.actionType === 'npc_item_ritual') && (
                                <button
                                  type="button"
                                  data-testid={basePrereq.ok && isMapUnlocked ? `exploration-node-goto-${node.id}` : undefined}
                                  disabled={!basePrereq.ok || !isMapUnlocked}
                                  onClick={() => {
                                    const targetNpc =
                                      node.actionType === 'npc_item_ritual' && grantCfg && !hasGrantItem
                                        ? grantCfg.giverNpcId
                                        : node.targetNpcId;
                                    onNavigateToMap(node.mapId, targetNpc);
                                  }}
                                  className="px-3.5 py-1.5 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer"
                                >
                                  {node.actionType === 'npc_item_ritual' && !hasGrantItem
                                    ? `前往找【${giverNpcName}】领道具`
                                    : `前往【${activeMap.name}】与【${targetNpcName}】对话`}
                                </button>
                              )}

                              {!done && node.actionType === 'sparring_combat' && (
                                <>
                                  {!sparDefeated ? (
                                    <>
                                      <button
                                        type="button"
                                        disabled={!basePrereq.ok || !isMapUnlocked}
                                        onClick={() => onNavigateToMap(node.mapId, node.targetNpcId)}
                                        className="px-3 py-1.5 text-xs border border-[#C9A96E]/40 text-[#E2C896] hover:bg-[#C9A96E]/15 disabled:opacity-40 rounded-xs cursor-pointer"
                                      >
                                        前往地图寻访
                                      </button>
                                      <button
                                        type="button"
                                        disabled={!basePrereq.ok || !isMapUnlocked}
                                        onClick={() =>
                                          onNavigateToCombat(node.mapId, node.requiredKills?.monsterId)
                                        }
                                        className="px-3.5 py-1.5 text-xs font-semibold bg-[#B84A39] hover:bg-[#CA5947] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#F5EFE3] rounded-xs cursor-pointer"
                                      >
                                        发起演武切磋
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleNodeAction(node.id)}
                                      className="px-3.5 py-1.5 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114] rounded-xs cursor-pointer"
                                    >
                                      切磋胜出 · 领取奖励
                                    </button>
                                  )}
                                </>
                              )}

                              {!done && node.actionType === 'gather_handin' && (
                                <>
                                  {!fullPrereq.ok ? (
                                    <button
                                      type="button"
                                      disabled={!basePrereq.ok}
                                      onClick={() =>
                                        onNavigateToSkill(node.suggestedSkillId ?? 'woodcutting')
                                      }
                                      className="px-3.5 py-1.5 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer"
                                    >
                                      前往生活采集材料
                                    </button>
                                  ) : node.targetNpcId ? (
                                    <button
                                      type="button"
                                      disabled={!isMapUnlocked}
                                      onClick={() => onNavigateToMap(node.mapId, node.targetNpcId)}
                                      className="px-3.5 py-1.5 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DAE8C] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#0D1114] rounded-xs cursor-pointer"
                                    >
                                      材料已齐 · 前往交付给【{targetNpcName}】
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={!isMapUnlocked}
                                      onClick={() => handleNodeAction(node.id)}
                                      className="px-3.5 py-1.5 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DAE8C] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#0D1114] rounded-xs cursor-pointer"
                                    >
                                      材料已齐 · 交付材料并完成探索
                                    </button>
                                  )}
                                </>
                              )}

                              {activeTimer && state.activity.type === 'exploration' && state.activity.nodeId === node.id && (
                                <button type="button" className="text-xs text-[#E2C896] underline" onClick={onCancelSurvey}>取消调查</button>
                              )}
                              {!done && node.puzzleId && linkedPuzzle && !puzzleSolved && (
                                <button
                                  type="button"
                                  data-testid={`open-puzzle-${node.puzzleId}`}
                                  disabled={!isMapUnlocked}
                                  onClick={() => {
                                    setActivePuzzleId(node.puzzleId!);
                                    setSelectedOptionIds([]);
                                    setFeedback(null);
                                  }}
                                  className="px-3.5 py-1.5 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer"
                                >
                                  打开机关工作台（{linkedPuzzle.title}）
                                </button>
                              )}
                              {isDelayedL2Node ? (
                                <span
                                  data-testid={`delayed-l2-lock-${node.id}`}
                                  className="text-[11px] text-[#9A9386]"
                                >
                                  L2 持续产出节点（待 IMPL-C 激活，当前不可启动）
                                </span>
                              ) : (!done || node.repeatRewards) && node.actionType === 'timed_observation' && (() => {
                                const durText = formatObservationDuration(
                                  node.observationDurationSec ?? 600
                                );
                                return (
                                  <button
                                    type="button"
                                    disabled={!fullPrereq.ok || !isMapUnlocked || Boolean(activeTimer) || cooldown > 0}
                                    onClick={() => {
                                      if (node.targetNpcId && state.currentMapId !== node.mapId) {
                                        onNavigateToMap(node.mapId, node.targetNpcId);
                                      } else {
                                        const res = onStartTimedExploration(node.id);
                                        setFeedback({ ok: res.ok, text: res.message });
                                      }
                                    }}
                                    className="px-3.5 py-1.5 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DAE8C] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#0D1114] rounded-xs cursor-pointer font-num"
                                  >
                                    {activeTimer
                                      ? `观摩中 ${formatCountdownMmSs(timerRem)}`
                                      : cooldown > 0 ? `冷却中 ${formatCountdownMmSs(cooldown)}`
                                      : node.repeatRewards ? `${done ? '再次采集' : '首次采集'}（${durText} · 冷却 ${node.cooldownSec}秒）`
                                      : node.targetNpcId
                                        ? `前往【${targetNpcName}】开启观摩（${durText}）`
                                        : node.requireOnMap && state.currentMapId !== node.mapId
                                          ? `前往【${activeMap.name}】开启观摩（${durText}）`
                                          : `开启静心观摩（${durText}）`}
                                  </button>
                                );
                              })()}

                              {rStatus && (
                                <button
                                  type="button"
                                  disabled={
                                    !isMapUnlocked ||
                                    rStatus.phase === 'locked' ||
                                    rStatus.phase === 'cooldown'
                                  }
                                  onClick={() => handleNodeAction(node.id)}
                                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-xs cursor-pointer font-num ${
                                    rStatus.phase === 'claimable'
                                      ? 'bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114]'
                                      : rStatus.phase === 'in_progress'
                                        ? 'bg-[#B84A39] hover:bg-[#CA5947] text-[#F5EFE3]'
                                        : 'bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317]'
                                  }`}
                                >
                                  {rStatus.phase === 'cooldown'
                                    ? `冷却中 ${formatCountdownMmSs(rStatus.cooldownRemainingSec)}`
                                    : rStatus.phase === 'in_progress'
                                      ? `前往讨伐（${rStatus.currentRoundKills}/${rStatus.requiredKills}）`
                                      : rStatus.phase === 'claimable'
                                        ? '交付本轮巡查领奖'
                                        : '接取本轮巡查'}
                                </button>
                              )}

                              {!done &&
                                !rStatus &&
                                node.actionType !== 'npc_dialogue' &&
                                node.actionType !== 'npc_item_ritual' &&
                                node.actionType !== 'sparring_combat' &&
                                node.actionType !== 'gather_handin' &&
                                node.actionType !== 'timed_observation' && (
                                  <>
                                    {basePrereq.ok &&
                                      isMapUnlocked &&
                                      (node.actionType === 'combat_clear' || Boolean(node.requiredKills)) &&
                                      node.mapId !== XI_M17_MAP_ID && (
                                        <button
                                          type="button"
                                          data-testid={`exploration-node-goto-${node.id}`}
                                          onClick={() =>
                                            onNavigateToCombat(node.mapId, node.requiredKills?.monsterId)
                                          }
                                          className="px-3 py-1.5 text-xs font-semibold bg-[#B84A39] hover:bg-[#CA5947] text-[#F5EFE3] rounded-xs cursor-pointer"
                                        >
                                          前往战斗
                                        </button>
                                      )}
                                    {basePrereq.ok &&
                                      isMapUnlocked &&
                                      node.actionType !== 'combat_clear' &&
                                      !node.requiredKills &&
                                      node.requireOnMap &&
                                      state.currentMapId !== node.mapId &&
                                      node.mapId !== XI_M17_MAP_ID && (
                                        <button
                                          type="button"
                                          data-testid={`exploration-node-goto-${node.id}`}
                                          onClick={() => onNavigateToMap(node.mapId, node.targetNpcId)}
                                          className="px-3 py-1.5 text-xs font-semibold border border-[#C9A96E]/45 text-[#E2C896] hover:bg-[#C9A96E]/15 rounded-xs cursor-pointer"
                                        >
                                          前往 · {activeMap.name}
                                        </button>
                                      )}
                                    <button
                                      type="button"
                                      disabled={!basePrereq.ok || !isMapUnlocked}
                                      onClick={() => handleNodeAction(node.id, node.puzzleId)}
                                      className="px-3.5 py-1.5 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer"
                                    >
                                      {!fullPrereq.ok && node.requiredKills
                                        ? '前往历练讨伐'
                                        : linkedPuzzle && !puzzleSolved
                                          ? '搜集线索并解谜'
                                          : '核验并完成探索'}
                                    </button>
                                  </>
                                )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Any remaining sealed hidden chain nodes */}
                      {hiddenSplit &&
                        hiddenSplit.sealed.map(({ node, reason }) => (
                          <div
                            key={node.id}
                            className="p-3.5 rounded-xs border border-dashed border-[#9E7AC4]/35 bg-[#12151E] flex flex-col justify-center gap-1.5"
                          >
                            <div className="text-sm font-serif-title font-bold text-[#C8A6F0]">
                              ？？？ · 隐藏链未启封
                            </div>
                            <div className="text-xs text-[#9A9386]">{reason}</div>
                          </div>
                        ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
