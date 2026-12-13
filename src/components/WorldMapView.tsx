import React, { useEffect, useState } from 'react';
import { ITEMS } from '../game/data/items';
import { MAP_LIST } from '../game/data/maps';
import { getRealmByIndex } from '../game/data/realms';
import { WORLD_ERA_MAP } from '../game/data/worldLore';
import { formatCompactCn } from '../game/format';
import { getMapAppearingCharacters } from '../game/systems/characterAppearanceSystem';
import { checkBossAvailability, getEffectiveRespawnSec } from '../game/systems/combatSystem';
import { getMapClues } from '../game/systems/historicalClueSystem';
import { isMapVisibleInWorldMap } from '../game/systems/volumeVisibilitySystem';
import {
  VOLUME1_MAP_CHAIN,
  VOLUME2_MAP_CHAIN,
  VOLUME3_EIGHT_REGIONS_CHAIN,
  VOLUME4_ALL_MAP_CHAIN,
  VOLUME5_ALL_MAP_CHAIN,
  VOLUME6_MAP_CHAIN,
  VOLUME7_MAP_CHAIN,
  VOLUME8_ALL_MAP_CHAIN,
  VOLUME9_MAP_CHAIN,
  VOLUME10_ALL_MAP_CHAIN,
  VOLUME12_ALL_MAP_IDS,
} from '../game/data/explorationData';
import { VOLUME11_ALL_MAP_CHAIN } from '../game/data/aboveHeavensWorldData';
import {
  formatCountdownMmSs,
  getMapExplorationStatus,
  getNpcExplorationActions,
} from '../game/systems/explorationSystem';
import {
  getDisplayItem,
  getDisplayMap,
  getDisplayMonster,
  getVisibleMaps,
  getVisibleMonsters,
  getVisibleNpcs,
  getVisibleQuests,
  isModEnabled,
} from '../game/systems/modSystem';
import {
  canAcceptQuest,
  diagnoseMapQuestUnlockCondition,
  getNpcQuestTalkActions,
} from '../game/systems/questSystem';
import { DerivedStats, GameState, MapDefinition, MapZoneType } from '../game/types';

interface WorldMapViewProps {
  onOpenVolume12?: () => void;
  state: GameState;
  stats: DerivedStats;
  preferredNpcId?: string | null;
  onTravelMap: (mapId: string) => void;
  onStartCombat: (mapId: string, monsterId: string, autoContinue: boolean) => void;
  onBuyShopItem: (npcId: string, itemId: string, qty: number) => void;
  onRestSafeZone: () => void;
  onAcceptQuest: (questId: string) => void;
  onClaimQuest: (questId: string) => void;
  onGoToQuest: (questId: string) => void;
  onStartGather: (actionId: string) => void;
  onExploreClue: (clueId: string) => void;
  onInteractCharacter: (characterId: string) => void;
  onStartCharacterVisitQuest?: (characterId: string) => void;
  onClaimCharacterVisitQuest?: (characterId: string) => void;
  onOpenExploration?: (mapId: string) => void;
  onNpcExplorationAction?: (
    npcId: string,
    nodeId: string,
    kind: 'grant_item' | 'complete_dialogue' | 'handin_items'
  ) => { ok: boolean; message: string; dialogueText?: string };
  onTalkQuestNpc?: (
    npcId: string,
    questId: string
  ) => { ok: boolean; message: string; dialogueText?: string };
  onStartTimedExploration?: (nodeId: string) => { ok: boolean; message: string };
}

const ZONE_TYPE_LABELS: Record<MapZoneType, string> = {
  safe: '安全休整区',
  adventure: '探索冒险区',
  secret_realm: '独立秘境区',
  historical_trial: '古史试炼区',
  forbidden_zone: '荒古禁区',
  restricted_reference: '受限参照区域',
};

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  onOpenVolume12,
  state,
  stats,
  preferredNpcId,
  onTravelMap,
  onStartCombat,
  onBuyShopItem,
  onRestSafeZone,
  onAcceptQuest,
  onClaimQuest,
  onGoToQuest,
  onExploreClue,
  onInteractCharacter,
  onStartCharacterVisitQuest,
  onClaimCharacterVisitQuest,
  onOpenExploration,
  onNpcExplorationAction,
  onTalkQuestNpc,
  onStartTimedExploration,
}) => {
  const [selectedMapId, setSelectedMapId] = useState<string>(state.currentMapId);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(preferredNpcId ?? null);
  const [npcDialogueReply, setNpcDialogueReply] = useState<{
    npcId: string;
    npcName: string;
    text: string;
    ok: boolean;
  } | null>(null);

  useEffect(() => {
    setSelectedMapId(state.currentMapId);
  }, [state.currentMapId]);

  useEffect(() => {
    if (preferredNpcId) {
      setActiveNpcId(preferredNpcId);
      setNpcDialogueReply(null);
    }
  }, [preferredNpcId]);

  const pzModEnabled = isModEnabled(state, 'perfect_zhetian');

  const modeAllowedMaps = getVisibleMaps(state);
  // Hide un-unlocked regions and locked Mod volume regions from World Map
  const visibleMaps = modeAllowedMaps
    .filter((m) => isMapVisibleInWorldMap(state, m))
    .map((m) => getDisplayMap(state, m.id));

  const safeMapId = visibleMaps.some((m) => m.id === selectedMapId)
    ? selectedMapId
    : (visibleMaps[0]?.id ?? 'novice_village');
  const selectedMap = getDisplayMap(state, safeMapId);
  const isUnlocked = state.unlockedMaps.includes(selectedMap.id);
  const npcs = getVisibleNpcs(state, selectedMap.id);
  const monsters = getVisibleMonsters(state, selectedMap.id)
    .filter((mob) => !mob.excludeFromRandomMapPool)
    .map((mob) => getDisplayMonster(state, mob.id) ?? mob);
  const visibleQuests = getVisibleQuests(state);
  const mapClues = pzModEnabled ? getMapClues(state, selectedMap.id) : [];
  const mapCharacters = pzModEnabled ? getMapAppearingCharacters(state, selectedMap.id) : [];
  const activeNpc = npcs.find((n) => n.id === activeNpcId) ?? npcs[0] ?? null;
  const isExplorationChainMap =
    VOLUME1_MAP_CHAIN.includes(selectedMap.id) ||
    VOLUME2_MAP_CHAIN.includes(selectedMap.id) ||
    VOLUME3_EIGHT_REGIONS_CHAIN.includes(selectedMap.id) ||
    VOLUME4_ALL_MAP_CHAIN.includes(selectedMap.id) ||
    VOLUME5_ALL_MAP_CHAIN.includes(selectedMap.id) ||
    VOLUME6_MAP_CHAIN.includes(selectedMap.id) ||
    VOLUME7_MAP_CHAIN.includes(selectedMap.id) ||
    VOLUME8_ALL_MAP_CHAIN.includes(selectedMap.id) ||
    VOLUME9_MAP_CHAIN.includes(selectedMap.id) ||
    VOLUME10_ALL_MAP_CHAIN.includes(selectedMap.id) ||
    VOLUME11_ALL_MAP_CHAIN.includes(selectedMap.id) ||
    VOLUME12_ALL_MAP_IDS.includes(selectedMap.id);
  const v1Summary =
    pzModEnabled && isExplorationChainMap
      ? getMapExplorationStatus(state, selectedMap.id)
      : null;

  const isV12RegionGroup = (g?: MapDefinition['regionGroup']) =>
    g === 'v12_soul_river' ||
    g === 'v12_emperor_tomb' ||
    g === 'v12_four_poles' ||
    g === 'v12_plateau_periphery' ||
    g === 'v12_plateau_buffer' ||
    g === 'v12_plateau_core' ||
    g === 'v12_dark_altar' ||
    g === 'v12_ancient_netherworld';

  const safeMaps = visibleMaps.filter(
    (m) =>
      m.type === 'safe' &&
      m.regionGroup !== 'exotic_realm' &&
      m.regionGroup !== 'border_war' &&
      m.regionGroup !== 'immortal_domain' &&
      m.regionGroup !== 'burial_ground' &&
      m.regionGroup !== 'longevity_road' &&
      m.regionGroup !== 'sea_of_realms' &&
      m.regionGroup !== 'dam_beyond' &&
      m.regionGroup !== 'dark_land' &&
      m.regionGroup !== 'ultimate_ancient_land' &&
      m.regionGroup !== 'above_heavens' &&
      !isV12RegionGroup(m.regionGroup)
  );
  const eightRegionsMaps = visibleMaps.filter((m) => m.regionGroup === 'eight_regions');
  const upperRealmMaps = visibleMaps.filter(
    (m) => m.regionGroup === 'upper_provinces' || m.regionGroup === 'xiangu_ruins'
  );
  const nineHeavensMaps = visibleMaps.filter(
    (m) => m.regionGroup === 'nine_heavens_borderland' || m.regionGroup === 'original_imperial_city'
  );
  const exoticRealmMaps = visibleMaps.filter((m) => m.regionGroup === 'exotic_realm');
  const borderWarMaps = visibleMaps.filter((m) => m.regionGroup === 'border_war');
  const immortalDomainMaps = visibleMaps.filter((m) => m.regionGroup === 'immortal_domain');
  const burialGroundMaps = visibleMaps.filter((m) => m.regionGroup === 'burial_ground');
  const longevityRoadMaps = visibleMaps.filter((m) => m.regionGroup === 'longevity_road');
  const seaOfRealmsMaps = visibleMaps.filter((m) => m.regionGroup === 'sea_of_realms');
  const damBeyondMaps = visibleMaps.filter((m) => m.regionGroup === 'dam_beyond');
  const darkLandMaps = visibleMaps.filter((m) => m.regionGroup === 'dark_land');
  const ultimateAncientLandMaps = visibleMaps.filter((m) => m.regionGroup === 'ultimate_ancient_land');
  const aboveHeavensMaps = visibleMaps.filter((m) => m.regionGroup === 'above_heavens');
  const volume12Maps = visibleMaps.filter((m) => isV12RegionGroup(m.regionGroup));
  const adventureMaps = visibleMaps.filter(
    (m) =>
      m.type === 'adventure' &&
      m.regionGroup !== 'eight_regions' &&
      m.regionGroup !== 'upper_provinces' &&
      m.regionGroup !== 'xiangu_ruins' &&
      m.regionGroup !== 'nine_heavens_borderland' &&
      m.regionGroup !== 'original_imperial_city' &&
      m.regionGroup !== 'exotic_realm' &&
      m.regionGroup !== 'border_war' &&
      m.regionGroup !== 'immortal_domain' &&
      m.regionGroup !== 'burial_ground' &&
      m.regionGroup !== 'longevity_road' &&
      m.regionGroup !== 'sea_of_realms' &&
      m.regionGroup !== 'dam_beyond' &&
      m.regionGroup !== 'dark_land' &&
      m.regionGroup !== 'ultimate_ancient_land' &&
      m.regionGroup !== 'above_heavens' &&
      !isV12RegionGroup(m.regionGroup)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">世界舆图</h1>
          <p className="text-xs text-[#A8A090] mt-1">
            安全城镇用于交接任务、商铺交易与调息；冒险地域可选择普通、精英或首领挂机历练。
          </p>
        </div>
        <div className="text-xs text-[#A8A090]">
          已探明区域 <strong className="font-num text-[#E2C896]">{state.unlockedMaps.length}</strong> / {visibleMaps.length}
          {visibleMaps.length < MAP_LIST.length && (
            <span className="ml-1.5 text-[#787266]">（更远纪元界域尚隐于迷雾中）</span>
          )}
        </div>
      </div>

      {/* Map Selector Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Safe Zones */}
        <div className="p-4 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-2.5">
          <h2 className="text-xs font-semibold text-[#67B996] tracking-wider">安全区域（城镇村落）</h2>
          <div className="flex flex-wrap gap-2">
            {safeMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3.5 py-2 text-xs rounded-xs border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                      : unlocked
                        ? 'bg-[#1A1F29] text-[#E8E2D5] border-[#E8E2D5]/12 hover:border-[#C9A96E]/50'
                        : 'bg-[#12151B] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  {m.name} {!unlocked && '(未解锁)'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Adventure Zones */}
        <div className="p-4 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-2.5">
          <h2 className="text-xs font-semibold text-[#E07A68] tracking-wider">冒险区域（历练与秘境）</h2>
          <div className="flex flex-wrap gap-2">
            {adventureMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3.5 py-2 text-xs rounded-xs border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#B84A39] text-[#F5EFE3] border-[#B84A39] font-semibold'
                      : unlocked
                        ? 'bg-[#1A1F29] text-[#E8E2D5] border-[#E8E2D5]/12 hover:border-[#B84A39]/60'
                        : 'bg-[#12151B] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  {m.name} {!unlocked && '(未解锁)'}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Volume 3 Lower Realm Eight Regions Grouped Atlas (Mod Only) */}
      {eightRegionsMaps.length > 0 && (
        <div
          data-testid="worldmap-eight-regions-group"
          className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#E2C896] tracking-wider">
              第三卷 · 下界八域（荒·火·石·沧·青·雷·魔·玄 · 可自由往返）
            </h2>
            <span className="text-[11px] font-num text-[#8E8677]">
              已解锁 {eightRegionsMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {eightRegionsMaps.length} 域
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {eightRegionsMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                      : unlocked
                        ? 'bg-[#1A1F29] text-[#E8E2D5] border-[#E8E2D5]/12 hover:border-[#C9A96E]/55'
                        : 'bg-[#12151B] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate">
                    {m.name} {!unlocked && '(未解锁)'}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-[#2B2214]' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 4 Three Thousand Dao Provinces & Xiangu Ruins Grouped Atlas (Mod Only) */}
      {upperRealmMaps.length > 0 && (
        <div
          data-testid="worldmap-upper-realm-group"
          className="p-4 bg-[#151921] border border-[#9E7AC4]/35 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#D8B4FE] tracking-wider">
              第四卷 · 上界三千道州与仙古四层遗地（可自由往返）
            </h2>
            <span className="text-[11px] font-num text-[#8E8677]">
              已解锁 {upperRealmMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {upperRealmMaps.length} 域
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {upperRealmMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#9E7AC4] text-[#111317] border-[#9E7AC4] font-semibold'
                      : unlocked
                        ? 'bg-[#1A1F29] text-[#E8E2D5] border-[#E8E2D5]/12 hover:border-[#9E7AC4]/60'
                        : 'bg-[#12151B] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate">
                    {m.name} {!unlocked && '(未解锁)'}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-[#1D1229]' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.isOriginalProvince ? '[原创] ' : ''}
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 5 Nine Heavens & Ten Earths · Borderland Imperial Pass Prelude Grouped Atlas (Mod Only) */}
      {nineHeavensMaps.length > 0 && (
        <div
          data-testid="worldmap-nine-heavens-group"
          className="p-4 bg-[#151921] border border-[#B84A39]/40 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#F0A496] tracking-wider">
              第五卷 · 九天十地与边荒帝关前奏（三千道州属十地 · 帝关与原始帝城严格分立）
            </h2>
            <span className="text-[11px] font-num text-[#8E8677]">
              已解锁 {nineHeavensMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {nineHeavensMaps.length} 域
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {nineHeavensMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#B84A39] text-[#F5EFE3] border-[#B84A39] font-semibold'
                      : unlocked
                        ? 'bg-[#1A1F29] text-[#E8E2D5] border-[#E8E2D5]/12 hover:border-[#B84A39]/60'
                        : 'bg-[#12151B] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate">
                    {m.name} {!unlocked && '(未解锁)'}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-[#F8D8D2]' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 6 Exotic Realm · Immortal Royal Clans Grouped Atlas (Mod Only) */}
      {exoticRealmMaps.length > 0 && (
        <div
          data-testid="worldmap-exotic-realm-group"
          className="p-4 bg-[#17131D] border border-purple-500/40 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-purple-200 tracking-wider">
              第六卷 · 异域与不朽王族（天渊跨界 · 黑砂集安全聚落 · 王族与帝族外围）
            </h2>
            <span className="text-[11px] font-num text-[#8E8677]">
              已解锁 {exoticRealmMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {exoticRealmMaps.length} 域
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {exoticRealmMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-purple-700 text-[#F5EFE3] border-purple-400 font-semibold'
                      : unlocked
                        ? 'bg-[#1D1826] text-[#E8E2D5] border-purple-400/20 hover:border-purple-400/60'
                        : 'bg-[#121017] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate flex items-center gap-1">
                    <span className="truncate">{m.name}</span>
                    {m.type === 'safe' && (
                      <span className="text-[10px] px-1 rounded bg-emerald-900/70 text-emerald-200 shrink-0">
                        安全
                      </span>
                    )}
                    {!unlocked && <span className="shrink-0">(未解锁)</span>}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-purple-100' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 7 Border War · Battlefield Frontlines Grouped Atlas (Mod Only) */}
      {borderWarMaps.length > 0 && (
        <div
          data-testid="worldmap-border-war-group"
          className="p-4 bg-[#1B1314] border border-red-500/40 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-red-200 tracking-wider">
              第七卷 · 异域边荒烽火与不朽王影（前线大营安全据点 · 八大边荒战争战区）
            </h2>
            <span className="text-[11px] font-num text-[#8E8677]">
              已解锁 {borderWarMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {borderWarMaps.length} 战区
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {borderWarMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-red-700 text-[#F5EFE3] border-red-400 font-semibold'
                      : unlocked
                        ? 'bg-[#24181A] text-[#E8E2D5] border-red-400/20 hover:border-red-400/60'
                        : 'bg-[#151011] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate flex items-center gap-1">
                    <span className="truncate">{m.name}</span>
                    {m.type === 'safe' && (
                      <span className="text-[10px] px-1 rounded bg-emerald-900/70 text-emerald-200 shrink-0">
                        安全大营
                      </span>
                    )}
                    {!unlocked && <span className="shrink-0">(未解锁)</span>}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-red-100' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 8 Immortal Domain Grouped Atlas (Mod Only — Luminous Gold/Cyan) */}
      {immortalDomainMaps.length > 0 && (
        <div
          data-testid="worldmap-immortal-domain-group"
          className="p-4 bg-[#0F1922] border border-cyan-400/35 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-cyan-200 tracking-wider">
              第八卷 · 仙域长生纪元（古老仙城安全枢纽 · 八大仙域区域）
            </h2>
            <span className="text-[11px] font-num text-[#8E8677]">
              已解锁 {immortalDomainMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {immortalDomainMaps.length} 区域
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {immortalDomainMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-600 text-[#07131B] border-cyan-300 font-semibold'
                      : unlocked
                        ? 'bg-[#152330] text-[#E8E2D5] border-cyan-400/25 hover:border-cyan-400/60'
                        : 'bg-[#0C1219] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate flex items-center gap-1">
                    <span className="truncate">{m.name}</span>
                    {m.type === 'safe' && (
                      <span className="text-[10px] px-1 rounded bg-emerald-900/70 text-emerald-200 shrink-0">
                        安全仙城
                      </span>
                    )}
                    {!unlocked && <span className="shrink-0">(未解锁)</span>}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-[#0B2230]' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 8 Burial Ground Grouped Atlas (Mod Only — Ancient Ink & Dark Gold) */}
      {burialGroundMaps.length > 0 && (
        <div
          data-testid="worldmap-burial-ground-group"
          className="p-4 bg-[#110E0B] border border-amber-700/45 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-amber-200 tracking-wider">
              第八卷 · 独立葬土世界（葬族聚落安全枢纽 · 墨色暗金八大秘境）
            </h2>
            <span className="text-[11px] font-num text-[#8E8677]">
              已解锁 {burialGroundMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {burialGroundMaps.length} 秘境
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {burialGroundMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-700 text-[#FAF3E0] border-amber-400 font-semibold'
                      : unlocked
                        ? 'bg-[#19140E] text-amber-100 border-amber-700/35 hover:border-amber-500/65'
                        : 'bg-[#0E0C0A] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate flex items-center gap-1">
                    <span className="truncate">{m.name}</span>
                    {m.type === 'safe' && (
                      <span className="text-[10px] px-1 rounded bg-amber-900/75 text-amber-200 shrink-0">
                        葬族聚落
                      </span>
                    )}
                    {!unlocked && <span className="shrink-0">(未解锁)</span>}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-amber-100' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 8 Longevity Ancient Road Front Section (Hidden Dual-Line Convergence Map) */}
      {longevityRoadMaps.length > 0 && (
        <div
          data-testid="worldmap-longevity-road-group"
          className="p-4 bg-gradient-to-r from-[#0F1A22] to-[#1A140D] border border-[#C9A96E]/50 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#E2C896] tracking-wider">
              第八卷 · 双线交汇隐藏古路（长生古路·前段 · 完整界海与终极古地保持封印）
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {longevityRoadMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3.5 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C9A96E] text-[#111317] border-[#E2C896] font-semibold'
                      : unlocked
                        ? 'bg-[#1D222B] text-[#F5EFE3] border-[#C9A96E]/35 hover:border-[#C9A96E]/70'
                        : 'bg-[#12151B] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  {m.name} {!unlocked && '(未解锁)'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 9 Sea of Realms Grouped Atlas (Mod Only — Deep Starlight & Abyssal Cyan) */}
      {seaOfRealmsMaps.length > 0 && (
        <div
          data-testid="worldmap-sea-of-realms-group"
          className="p-4 bg-gradient-to-br from-[#09131E] via-[#0C1D2B] to-[#121629] border border-cyan-500/45 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-cyan-200 tracking-wider">
              第九卷 · 界海万界沉浮（筹备港 / 初始航道 / 六大破碎世界 / 接引古殿 / 黑潮海域 / 堤坝前沿远眺域）
            </h2>
            <span className="text-[11px] font-num text-cyan-300/80">
              已解锁 {seaOfRealmsMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {seaOfRealmsMaps.length} 海域
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {seaOfRealmsMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-500 text-[#06131C] border-cyan-200 font-semibold'
                      : unlocked
                        ? 'bg-[#102334] text-[#E8E2D5] border-cyan-400/30 hover:border-cyan-300/70'
                        : 'bg-[#0A1018] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate flex items-center gap-1">
                    <span className="truncate">{m.name}</span>
                    {m.type === 'safe' && (
                      <span className="text-[10px] px-1 rounded bg-emerald-900/70 text-emerald-200 shrink-0">
                        安全渡口
                      </span>
                    )}
                    {!unlocked && <span className="shrink-0">(未解锁)</span>}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-[#082030]' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 10 Dam Beyond Grouped Atlas (Mod Only — Ash-Gray Ancient Dam Stone) */}
      {damBeyondMaps.length > 0 && (
        <div
          data-testid="worldmap-dam-beyond-group"
          className="p-4 bg-gradient-to-br from-[#161514] via-[#1D1B19] to-[#141413] border border-stone-500/55 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-stone-200 tracking-wider">
              第十卷 · 堤坝彼岸（登陆锚点营 / 古老尸骸带 / 古兵器残骸区 / 残暴暗潮边缘 / 万古刻痕遗址）
            </h2>
            <span className="text-[11px] font-num text-stone-300/80">
              已解锁 {damBeyondMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {damBeyondMaps.length} 区域
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {damBeyondMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-stone-300 text-[#11100E] border-amber-300 font-semibold'
                      : unlocked
                        ? 'bg-[#22201D] text-[#E8E2D5] border-stone-500/40 hover:border-amber-300/60'
                        : 'bg-[#11100F] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate flex items-center gap-1">
                    <span className="truncate">{m.name}</span>
                    {m.type === 'safe' && (
                      <span className="text-[10px] px-1 rounded bg-emerald-900/70 text-emerald-200 shrink-0">
                        安全锚点
                      </span>
                    )}
                    {!unlocked && <span className="shrink-0">(未解锁)</span>}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-[#292524]' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 10 Dark Land Grouped Atlas (Mod Only — Black-Gold & Dusk Crimson) */}
      {darkLandMaps.length > 0 && (
        <div
          data-testid="worldmap-dark-land-group"
          className="p-4 bg-gradient-to-br from-[#171110] via-[#1C1413] to-[#120F0E] border border-amber-800/55 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-amber-200 tracking-wider">
              第十卷 · 黑暗之地（外围荒原 / 黑暗古战场 / 法则裂谷 / 深层接引古殿群）
            </h2>
            <span className="text-[11px] font-num text-amber-300/80">
              已解锁 {darkLandMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {darkLandMaps.length} 区域
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {darkLandMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-600 text-[#140E0C] border-amber-200 font-semibold'
                      : unlocked
                        ? 'bg-[#241A17] text-[#E8E2D5] border-amber-700/40 hover:border-amber-400/70'
                        : 'bg-[#120D0C] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate flex items-center gap-1">
                    <span className="truncate">{m.name}</span>
                    {!unlocked && <span className="shrink-0">(未解锁)</span>}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-[#2C1A12]' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 10 Ultimate Ancient Land Grouped Atlas (Mod Only — Stark Pale-Ink Stone) */}
      {ultimateAncientLandMaps.length > 0 && (
        <div
          data-testid="worldmap-ultimate-ancient-land-group"
          className="p-4 bg-gradient-to-br from-[#121316] via-[#191B20] to-[#0E0F12] border border-zinc-500/55 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-zinc-100 tracking-wider">
              第十卷 · 终极古地（外围石山 / 古史碑林 / 终极黑暗屏障[非刷怪] / 上苍通道远眺台[严封]）
            </h2>
            <span className="text-[11px] font-num text-zinc-300/80">
              已解锁 {ultimateAncientLandMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {ultimateAncientLandMaps.length} 区域
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ultimateAncientLandMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) onTravelMap(m.id);
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-zinc-200 text-[#0F1013] border-white font-semibold'
                      : unlocked
                        ? 'bg-[#1E2026] text-[#E8E2D5] border-zinc-500/40 hover:border-zinc-300/70'
                        : 'bg-[#0F1013] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate flex items-center gap-1">
                    <span className="truncate">{m.name}</span>
                    {!unlocked && <span className="shrink-0">(未解锁)</span>}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-[#27272A]' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 11 Above Heavens Grouped Atlas (Mod Only) */}
      {aboveHeavensMaps.length > 0 && (
        <div
          data-testid="worldmap-above-heavens-group"
          className="p-4 bg-[#151921] border border-[#C9A96E]/45 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#E2C896] tracking-wider">
              第十一卷 · 上苍之上（白玉锚界台安全港 · 九大侵蚀异域 · 隐藏无始无终之隙）
            </h2>
            <span className="text-[11px] font-num text-[#A8A090]">
              已解锁 {aboveHeavensMaps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
              {aboveHeavensMaps.length} 区域
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {aboveHeavensMaps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (
                      unlocked &&
                      !m.restrictedReference &&
                      m.zoneType !== 'restricted_reference'
                    ) {
                      onTravelMap(m.id);
                    }
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                      : unlocked
                        ? 'bg-[#191E28] text-[#E8E2D5] border-[#C9A96E]/30 hover:border-[#C9A96E]/70'
                        : 'bg-[#101319] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate flex items-center gap-1">
                    <span className="truncate">{m.name}</span>
                    {m.type === 'safe' && (
                      <span className="text-[10px] text-[#67B996] shrink-0">· 安全</span>
                    )}
                    {!unlocked && <span className="shrink-0">(未解锁)</span>}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-[#231D12]' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Volume 12 Weird Plateau & Ancient Netherworld Atlas (Mod Only) */}
      {volume12Maps.length > 0 && (
        <div
          data-testid="worldmap-volume12-group"
          className="p-4 bg-[#151921] border border-[#D49A7A]/45 rounded-xs space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#F0B27A] tracking-wider">
              第十二卷 · 诡异高原（三条主通道 · 高原外围/缓冲/核心 · 黑暗祭坛 · 古地府隐藏 4 图）
            </h2>
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-num text-[#A8A090]">
                已解锁 {volume12Maps.filter((m) => state.unlockedMaps.includes(m.id)).length} /{' '}
                {volume12Maps.length} 区域
              </span>
              {onOpenVolume12 && (
                <button
                  type="button"
                  data-testid="worldmap-open-v12-terminal"
                  onClick={onOpenVolume12}
                  className="px-2 py-0.5 text-[11px] bg-[#C9A96E]/15 border border-[#C9A96E]/45 text-[#E2C896] hover:bg-[#C9A96E]/25 rounded-xs cursor-pointer"
                >
                  高原终端
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {volume12Maps.map((m) => {
              const unlocked = state.unlockedMaps.includes(m.id);
              const active = selectedMapId === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMapId(m.id);
                    setActiveNpcId(null);
                    if (unlocked) {
                      onTravelMap(m.id);
                    }
                  }}
                  className={`px-3 py-2 text-xs rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                      : unlocked
                        ? 'bg-[#191E28] text-[#E8E2D5] border-[#D49A7A]/30 hover:border-[#D49A7A]/70'
                        : 'bg-[#101319] text-[#6B655B] border-[#E8E2D5]/6'
                  }`}
                >
                  <div className="truncate flex items-center gap-1">
                    <span className="truncate">{m.name}</span>
                    {!unlocked && <span className="shrink-0">(未解锁)</span>}
                  </div>
                  {m.regionTheme && (
                    <div
                      className={`text-[10px] truncate mt-0.5 ${
                        active ? 'text-[#231D12]' : 'text-[#8E8677]'
                      }`}
                    >
                      {m.regionTheme}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Map Banner + Details */}
      <section className="relative overflow-hidden border border-[#C9A96E]/20 rounded-xs bg-[#151921]">
        {selectedMap.backdropImage && (
          <div className="relative h-40 w-full overflow-hidden">
            <img
              src={selectedMap.backdropImage}
              alt={selectedMap.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-55"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(to top, #151921 8%, rgba(21,25,33,0.55) 55%, rgba(21,25,33,0.2) 100%)',
              }}
            />
            <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <div className="text-xs text-[#C9A96E]">
                  {selectedMap.type === 'safe' ? '安全区域' : `危险等级 ${selectedMap.dangerLevel}`}
                  <span aria-hidden="true"> · </span>
                  推荐境界：{getRealmByIndex(selectedMap.recommendedRealmIndex).fullName}
                  {selectedMap.recommendedPower > 0 && (
                    <>
                      <span aria-hidden="true"> · </span>
                      推荐战力：<span className="font-num">{formatCompactCn(selectedMap.recommendedPower)}</span>
                    </>
                  )}
                </div>
                <h2 className="font-serif-title text-2xl font-bold text-[#F5EFE3] mt-0.5">
                  {selectedMap.name}
                </h2>
              </div>
              {selectedMap.type === 'safe' &&
                !selectedMap.restrictedReference &&
                selectedMap.zoneType !== 'restricted_reference' &&
                isUnlocked && (
                <button
                  type="button"
                  onClick={onRestSafeZone}
                  className="px-4 py-2 bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114] font-semibold text-xs rounded-xs cursor-pointer whitespace-nowrap"
                >
                  客栈调息（回满气血内力）
                </button>
              )}
            </div>
          </div>
        )}

        <div className="p-5 space-y-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded-xs bg-[#202632] text-[#E2C896] border border-[#C9A96E]/25">
                {ZONE_TYPE_LABELS[(selectedMap.zoneType ?? selectedMap.type) as MapZoneType] ?? '区域'}
              </span>
              {selectedMap.specialRuleSummary && (
                <span className="text-[#7EC8A7]">{selectedMap.specialRuleSummary}</span>
              )}
            </div>
            <p className="text-sm text-[#D6CEBE]">{selectedMap.description}</p>
            <p className="text-xs text-[#8E8677] italic">{selectedMap.flavorText}</p>
            <div className="text-xs text-[#A8A090] pt-1">
              特色产出：{selectedMap.specialResources.join(' · ')}
            </div>
            {selectedMap.subAreas && selectedMap.subAreas.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                {selectedMap.subAreas.map((sub) => (
                  <div
                    key={sub.id}
                    className="px-2.5 py-2 bg-[#1A1F29] border border-[#E8E2D5]/8 rounded-xs"
                  >
                    <div className="text-xs font-semibold text-[#E2C896]">{sub.name}</div>
                    <div className="text-[11px] text-[#8E8677]">{sub.summary}</div>
                  </div>
                ))}
              </div>
            )}
            {v1Summary && onOpenExploration && !selectedMap.restrictedReference && selectedMap.zoneType !== 'restricted_reference' && (
              <div className="mt-2 p-3 bg-[#181E28] border border-[#C9A96E]/30 rounded-xs flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-num text-[#D6CEBE]">
                  {VOLUME11_ALL_MAP_CHAIN.includes(selectedMap.id)
                    ? '第十一卷上苍之上探索'
                    : VOLUME7_MAP_CHAIN.includes(selectedMap.id)
                    ? '第七卷边荒烽火战区探索'
                    : VOLUME6_MAP_CHAIN.includes(selectedMap.id)
                      ? '第六卷异域王族探索'
                      : VOLUME5_ALL_MAP_CHAIN.includes(selectedMap.id)
                        ? '第五卷九天帝关探索'
                        : VOLUME4_ALL_MAP_CHAIN.includes(selectedMap.id)
                          ? '第四卷三千道州探索'
                          : VOLUME3_EIGHT_REGIONS_CHAIN.includes(selectedMap.id)
                            ? '第三卷下界八域探索'
                            : VOLUME2_MAP_CHAIN.includes(selectedMap.id)
                              ? '第二卷北海鲲鹏巢探索'
                              : '第一卷古迹探索'}
                  ：<strong className="text-[#E2C896]">{v1Summary.statusLabel}</strong> · 主线{' '}
                  {v1Summary.mainDone}/{v1Summary.mainTotal} · 谜题 {v1Summary.puzzlesSolved}/
                  {v1Summary.puzzlesTotal}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenExploration(selectedMap.id)}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] rounded-xs cursor-pointer"
                >
                  前往古迹探索
                </button>
              </div>
            )}
          </div>

          {!isUnlocked ? (
            <div className="p-4 bg-[#1C1717] border border-[#B84A39]/35 rounded-xs text-sm text-[#E08A7C]">
              此区域尚未解锁。解锁要求：
              {(() => {
                const questDiag = diagnoseMapQuestUnlockCondition(state, selectedMap);
                if (questDiag?.status === 'missing_quest_definition') {
                  return `前置任务配置缺失（${questDiag.completeQuestId}），暂无法开放。`;
                }
                if (questDiag?.status === 'quest_not_claimed') {
                  return `需先完成并领取任务【${questDiag.questTitle ?? questDiag.completeQuestId}】并达到【${getRealmByIndex(selectedMap.unlockCondition.minRealmIndex ?? 0).fullName}】。`;
                }
                if (
                  pzModEnabled &&
                  selectedMap.unlockCondition.requiredEraId &&
                  !state.lore.unlockedEras.includes(selectedMap.unlockCondition.requiredEraId)
                ) {
                  return `需先开启纪元【${WORLD_ERA_MAP[selectedMap.unlockCondition.requiredEraId]?.name}】并达到【${getRealmByIndex(selectedMap.unlockCondition.minRealmIndex ?? 0).fullName}】。`;
                }
                if (selectedMap.unlockCondition.requireImmortal && state.stage !== 'immortal') {
                  return '需完成「破武入道」，觉醒五行灵根踏入炼气期。';
                }
                if (
                  selectedMap.unlockCondition.anyOfConditions &&
                  selectedMap.unlockCondition.anyOfConditions.length > 0
                ) {
                  return `需达成任一前置解锁条件，并达到【${getRealmByIndex(selectedMap.unlockCondition.minRealmIndex ?? 0).fullName}】。`;
                }
                return `境界达到【${getRealmByIndex(selectedMap.unlockCondition.minRealmIndex ?? 0).fullName}】。`;
              })()}
            </div>
          ) : selectedMap.restrictedReference || selectedMap.zoneType === 'restricted_reference' ? (
            <div className="p-4 bg-[#18161E] border border-[#C9A96E]/35 rounded-xs space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#E2C896]">
                  受限参照区域 · 外围只读观测模式
                </span>
                <span className="text-[#67B996] font-semibold">
                  终极核心与原著真身封印完好
                </span>
              </div>
              <p className="text-[#D6CEBE] leading-relaxed">
                【{selectedMap.name}】独立于 16 张正式可玩地图之外，仅允许远距离外围观测、封印边界确认与历史已知事实查验。严禁发起任何战斗挑战、常规采集或离线挂机，亦永不解除
                <code className="mx-1 text-[#E2C896]">aboveHeavensSealed</code> /
                <code className="mx-1 text-[#E2C896]">ultimateCoreDeepSealed</code>。
              </p>
              <div className="text-[11px] text-[#8E8677]">
                当前境界位格：{getRealmByIndex(state.realmIndex).fullName} · 历史观测状态：
                {state.aboveHeavens?.observedM17Peripheral
                  ? '已完成外围边界只读确认'
                  : '只读参照状态（不可作为战斗驻留图）'}
              </div>
            </div>
          ) : selectedMap.type === 'safe' ? (
            /* Safe Zone NPCs, Landmark Interactions & Shop Interface */
            <div className="space-y-5 pt-2 border-t border-[#E8E2D5]/8">
            <div className="grid grid-cols-1 lg:grid-cols-[236px_1fr] gap-5">
              <div className="space-y-2">
                <div className="text-xs text-[#8E8677] font-medium">区域人物与古迹地标</div>
                {npcs.map((npc) => {
                  const npcActions = pzModEnabled ? getNpcExplorationActions(state, npc.id) : [];
                  const talkActions = getNpcQuestTalkActions(state, npc.id);
                  const totalActions = npcActions.length + talkActions.length;
                  return (
                    <button
                      key={npc.id}
                      type="button"
                      onClick={() => {
                        setActiveNpcId(npc.id);
                        setNpcDialogueReply(null);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xs border transition-colors cursor-pointer ${
                        activeNpc?.id === npc.id
                          ? 'bg-[#1E242E] border-[#C9A96E]/60 text-[#F5EFE3]'
                          : 'bg-[#181C24] border-[#E8E2D5]/6 text-[#A8A090] hover:text-[#F5EFE3]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold">{npc.name}</span>
                        {totalActions > 0 && (
                          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#C9A96E]/20 text-[#E2C896] border border-[#C9A96E]/40 rounded-xs shrink-0">
                            {npcActions.some((a) => a.timerRemainingSec !== undefined)
                              ? '观摩中'
                              : `剧情×${totalActions}`}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#8E8677]">{npc.role}</div>
                    </button>
                  );
                })}
              </div>

              {activeNpc && (
                <div className="space-y-4">
                  <div className="pb-3 border-b border-[#E8E2D5]/8">
                    <div className="flex items-baseline justify-between">
                      <h3 className="font-serif-title text-lg font-bold text-[#E2C896]">
                        {activeNpc.name}
                        <span className="ml-2 text-xs font-normal text-[#A8A090]">
                          {activeNpc.role}
                        </span>
                      </h3>
                      {activeNpc.services.includes('heal') && (
                        <button
                          type="button"
                          onClick={onRestSafeZone}
                          className="text-xs text-[#67B996] hover:underline cursor-pointer"
                        >
                          免费疗伤调息
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-[#D6CEBE] mt-2 leading-relaxed">
                      「{activeNpc.greeting}」
                    </p>
                    {npcDialogueReply && npcDialogueReply.npcId === activeNpc.id && (
                      <div
                        className={`mt-3 p-3 rounded-xs border text-xs leading-relaxed ${
                          npcDialogueReply.ok
                            ? 'bg-[#172220] border-[#4C9A7A]/45 text-[#B4E3CD]'
                            : 'bg-[#221717] border-[#B84A39]/45 text-[#E8A095]'
                        }`}
                      >
                        <div className="font-semibold text-[#E2C896] mb-1">
                          {npcDialogueReply.npcName} 回应：
                        </div>
                        <div>{npcDialogueReply.text}</div>
                      </div>
                    )}
                  </div>

                  {/* NPC Exploration Story Dialogues, Timed Rituals, Gather Hand-ins & Sparring */}
                  {(() => {
                    const npcActions = pzModEnabled
                      ? getNpcExplorationActions(state, activeNpc.id)
                      : [];
                    if (npcActions.length === 0) return null;
                    return (
                      <div className="space-y-2.5">
                        <div className="text-xs font-semibold text-[#E2C896] tracking-wider">
                          古迹剧情与特殊交互
                        </div>
                        {npcActions.map((act) => {
                          const isTimerActive =
                            act.kind === 'start_timer' &&
                            act.timerRemainingSec !== undefined &&
                            act.timerDurationSec;
                          const timerPct = isTimerActive
                            ? Math.min(
                                100,
                                Math.max(
                                  0,
                                  ((act.timerDurationSec! - act.timerRemainingSec!) /
                                    Math.max(1, act.timerDurationSec!)) *
                                    100
                                )
                              )
                            : 0;
                          return (
                            <div
                              key={act.key}
                              className="p-3.5 bg-[#191F2A] border border-[#C9A96E]/35 rounded-xs space-y-2.5"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="space-y-1">
                                  <div className="text-sm font-bold text-[#F5EFE3]">
                                    {act.title}
                                  </div>
                                  <p className="text-xs text-[#BDB5A5] leading-relaxed">
                                    {act.description}
                                  </p>
                                  {act.disabled && act.disabledReason && !isTimerActive && (
                                    <div className="text-[11px] text-[#E07A68]">
                                      条件未齐：{act.disabledReason}
                                    </div>
                                  )}
                                </div>
                                <div className="shrink-0">
                                  {act.kind === 'sparring_combat' && act.monsterId ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onStartCombat(selectedMap.id, act.monsterId!, false)
                                      }
                                      className="px-3.5 py-2 bg-[#B84A39] hover:bg-[#CA5947] text-[#F5EFE3] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
                                    >
                                      {act.buttonLabel}
                                    </button>
                                  ) : act.kind === 'start_timer' ? (
                                    <button
                                      type="button"
                                      disabled={act.disabled}
                                      onClick={() => {
                                        if (state.currentMapId !== selectedMap.id) {
                                          onTravelMap(selectedMap.id);
                                        }
                                        const res = onStartTimedExploration?.(act.nodeId);
                                        if (res) {
                                          setNpcDialogueReply({
                                            npcId: activeNpc.id,
                                            npcName: activeNpc.name,
                                            text: res.message,
                                            ok: res.ok,
                                          });
                                        }
                                      }}
                                      className="px-3.5 py-2 bg-[#4C9A7A] hover:bg-[#5DAE8C] disabled:bg-[#232934] disabled:text-[#8E8677] text-[#0D1114] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
                                    >
                                      {act.buttonLabel}
                                    </button>
                                  ) : act.kind === 'open_puzzle' ? (
                                    <button
                                      type="button"
                                      onClick={() => onOpenExploration?.(selectedMap.id)}
                                      className="px-3.5 py-2 bg-[#9E7AC4] hover:bg-[#B08ED6] text-[#111317] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
                                    >
                                      {act.buttonLabel}
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={act.disabled}
                                      onClick={() => {
                                        if (state.currentMapId !== selectedMap.id) {
                                          onTravelMap(selectedMap.id);
                                        }
                                        const res = onNpcExplorationAction?.(
                                          activeNpc.id,
                                          act.nodeId,
                                          act.kind as 'grant_item' | 'complete_dialogue' | 'handin_items'
                                        );
                                        if (res) {
                                          setNpcDialogueReply({
                                            npcId: activeNpc.id,
                                            npcName: activeNpc.name,
                                            text: res.dialogueText ?? res.message,
                                            ok: res.ok,
                                          });
                                        }
                                      }}
                                      className="px-3.5 py-2 bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
                                    >
                                      {act.buttonLabel}
                                    </button>
                                  )}
                                </div>
                              </div>

                              {isTimerActive && (
                                <div className="space-y-1">
                                  <div className="flex justify-between text-[11px] font-num text-[#7EC8A7]">
                                    <span>洗礼观摩进行中（可自由进行其他活动，到期自动完成）</span>
                                    <span>剩余 {formatCountdownMmSs(act.timerRemainingSec!)}</span>
                                  </div>
                                  <div className="h-1.5 bg-[#0F1218] rounded-xs overflow-hidden">
                                    <div
                                      className="h-full bg-[#4C9A7A] transition-all"
                                      style={{ width: `${timerPct}%` }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  {/* Active Quest Talk Interactions (bound strictly by questId) */}
                  {(() => {
                    const talkActions = getNpcQuestTalkActions(state, activeNpc.id);
                    if (talkActions.length === 0) return null;
                    return (
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#67B996] tracking-wider">
                          任务交谈
                        </div>
                        {talkActions.map((act) => (
                          <div
                            key={`talk_${act.questId}`}
                            className="p-3 bg-[#172022] border border-[#4C9A7A]/40 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                          >
                            <div className="space-y-0.5">
                              <div className="text-sm font-semibold text-[#F5EFE3]">
                                {act.questTitle}
                              </div>
                              <div className="text-xs text-[#A8A090]">
                                {act.targetName}（{act.current}/{act.required}）
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (state.currentMapId !== selectedMap.id) {
                                  onTravelMap(selectedMap.id);
                                }
                                const res = onTalkQuestNpc?.(activeNpc.id, act.questId);
                                if (res) {
                                  setNpcDialogueReply({
                                    npcId: activeNpc.id,
                                    npcName: activeNpc.name,
                                    text: res.dialogueText ?? res.message,
                                    ok: res.ok,
                                  });
                                }
                              }}
                              className="px-3.5 py-1.5 bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap shrink-0"
                            >
                              交谈推进
                            </button>
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  {/* NPC Related Quests */}
                  {visibleQuests.filter((q) => q.giverNpcId === activeNpc.id).length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#C9A96E]">相关任务</div>
                      {visibleQuests.filter((q) => q.giverNpcId === activeNpc.id).map((q) => {
                        const qState = state.quests[q.id];
                        const prereqMet =
                          !q.prereqQuestId || state.quests[q.prereqQuestId]?.status === 'claimed';
                        if (!prereqMet && !qState) return null;
                        const canAccept = !qState ? canAcceptQuest(state, q.id) : false;
                        return (
                          <div
                            key={q.id}
                            className="p-3 bg-[#1A1F29] border border-[#E8E2D5]/8 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <div className="text-sm font-semibold text-[#F5EFE3]">{q.title}</div>
                              <div className="text-xs text-[#A8A090] mt-0.5">{q.description}</div>
                            </div>
                            <div className="shrink-0">
                              {!qState ? (
                                canAccept ? (
                                  <button
                                    type="button"
                                    onClick={() => onAcceptQuest(q.id)}
                                    className="px-3.5 py-1.5 bg-[#C9A96E] text-[#111317] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
                                  >
                                    接取任务
                                  </button>
                                ) : (
                                  <span className="text-xs text-[#706A5F]">
                                    尚未满足前置条件
                                  </span>
                                )
                              ) : qState.status === 'completed' ? (
                                <button
                                  type="button"
                                  onClick={() => onClaimQuest(q.id)}
                                  className="px-3.5 py-1.5 bg-[#4C9A7A] text-[#0D1114] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
                                >
                                  领取奖励
                                </button>
                              ) : qState.status === 'claimed' ? (
                                <span className="text-xs text-[#67B996]">已完成</span>
                              ) : (
                                <div className="flex flex-col items-start sm:items-end gap-1">
                                  <span className="text-xs text-[#E2C896]">追踪进行中</span>
                                  <button
                                    type="button"
                                    onClick={() => onGoToQuest(q.id)}
                                    aria-label={`前往：${q.title}`}
                                    className="px-3.5 py-1 bg-[#1D2430] hover:bg-[#C9A96E] text-[#E2C896] hover:text-[#111317] border border-[#C9A96E]/50 text-xs font-semibold rounded-xs transition-colors cursor-pointer whitespace-nowrap"
                                  >
                                    前往
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* NPC Shop */}
                  {activeNpc.shopItems && activeNpc.shopItems.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#C9A96E]">商铺货架</span>
                        <span className="font-num text-xs text-[#E2C896]">
                          当前铜钱：{formatCompactCn(state.copper)}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {activeNpc.shopItems.map((si) => {
                          const def = getDisplayItem(state, si.itemId) ?? ITEMS[si.itemId];
                          if (!def) return null;
                          const canAfford = state.copper >= si.price;
                          return (
                            <div
                              key={si.itemId}
                              className="p-3 bg-[#1A1F29] border border-[#E8E2D5]/6 rounded-xs flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-[#F5EFE3] truncate">
                                  {def.name}
                                </div>
                                <div className="text-[11px] text-[#8E8677] truncate">
                                  {def.description}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() => onBuyShopItem(activeNpc.id, si.itemId, 1)}
                                className="px-3 py-1.5 text-xs bg-[#222834] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-40 text-[#E2C896] border border-[#C9A96E]/30 rounded-xs transition-colors cursor-pointer shrink-0 font-num whitespace-nowrap"
                              >
                                {si.price} 铜
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

              {/* Safe Zone Outer Patrol / Sparring Encounters (e.g. Stone Village wolf patrol & Young Shi Hao duel) */}
              {monsters.length > 0 && (
                <div className="pt-4 border-t border-[#E8E2D5]/8 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#E2C896] tracking-wider">
                      村外巡逻与演武切磋目标
                    </h3>
                    <span className="text-xs text-[#A8A090]">
                      我的战力：<strong className="font-num text-[#E2C896]">{formatCompactCn(stats.combatPower)}</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {monsters.map((mob) => {
                      const kills = state.codex.monsters[mob.id] ?? 0;
                      const isBoss = mob.tier === 'boss';
                      return (
                        <div
                          key={mob.id}
                          className={`p-3.5 rounded-xs border flex flex-col justify-between gap-2.5 ${
                            isBoss
                              ? 'bg-[#21181B] border-[#B84A39]/40'
                              : 'bg-[#1A1F29] border-[#E8E2D5]/8'
                          }`}
                        >
                          <div>
                            <div className="flex items-baseline justify-between gap-2">
                              <div className="flex items-baseline gap-2">
                                <span className="text-sm font-bold text-[#F5EFE3]">{mob.name}</span>
                                <span
                                  className={`text-xs font-medium ${
                                    isBoss ? 'text-[#E07A68]' : 'text-[#7EC8A7]'
                                  }`}
                                >
                                  {isBoss ? '十倍极难切磋' : '村外巡查'}
                                </span>
                              </div>
                              <span className="font-num text-xs text-[#A8A090]">Lv.{mob.level}</span>
                            </div>
                            <p className="text-xs text-[#9A9386] mt-1">{mob.description}</p>
                            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#BDB5A5] font-num">
                              <span>HP {formatCompactCn(mob.hp)}</span>
                              <span>攻 {formatCompactCn(mob.atk)}</span>
                              <span>防 {formatCompactCn(mob.def)}</span>
                              <span>已胜 {kills}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onStartCombat(selectedMap.id, mob.id, !isBoss)}
                            className={`w-full py-2 text-xs font-semibold rounded-xs transition-colors cursor-pointer ${
                              isBoss
                                ? 'bg-[#B84A39] hover:bg-[#CC5A48] text-[#F5EFE3]'
                                : 'bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317]'
                            }`}
                          >
                            {isBoss ? '发起演武切磋' : '开始村外巡查讨伐'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Adventure Zone NPCs (e.g. npc_gw_herb_elder) + Monster List */
            <div className="space-y-4 pt-2 border-t border-[#E8E2D5]/8">
              {npcs.length > 0 && (
                <div className="space-y-2.5 pb-4 border-b border-[#E8E2D5]/8">
                  <div className="text-xs font-semibold text-[#67B996] tracking-wider">
                    野外驻守人物与交付点
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {npcs.map((npc) => {
                      const npcActions = pzModEnabled ? getNpcExplorationActions(state, npc.id) : [];
                      const talkActions = getNpcQuestTalkActions(state, npc.id);
                      return (
                        <div
                          key={npc.id}
                          data-testid={`adventure-npc-${npc.id}`}
                          className="p-3.5 bg-[#18201E] border border-[#4C9A7A]/35 rounded-xs space-y-2"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-serif-title text-sm font-bold text-[#E2C896]">
                              {npc.name}
                            </span>
                            <span className="text-[11px] text-[#7EC8A7]">{npc.role}</span>
                          </div>
                          <p className="text-xs text-[#D6CEBE] leading-relaxed">「{npc.greeting}」</p>
                          {npcDialogueReply && npcDialogueReply.npcId === npc.id && (
                            <div
                              className={`p-2 rounded-xs border text-[11px] ${
                                npcDialogueReply.ok
                                  ? 'bg-[#15241E] border-[#4C9A7A]/45 text-[#B4E3CD]'
                                  : 'bg-[#241717] border-[#B84A39]/45 text-[#E8A095]'
                              }`}
                            >
                              {npcDialogueReply.text}
                            </div>
                          )}
                          {talkActions.length > 0 && (
                            <div className="space-y-2 pt-1">
                              {talkActions.map((act) => (
                                <div
                                  key={`adv_talk_${act.questId}`}
                                  className="p-2.5 bg-[#141D1E] border border-[#4C9A7A]/40 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                >
                                  <div className="space-y-0.5">
                                    <div className="text-xs font-semibold text-[#F5EFE3]">
                                      {act.questTitle}
                                    </div>
                                    <div className="text-[11px] text-[#A8A090]">
                                      {act.targetName}（{act.current}/{act.required}）
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (state.currentMapId !== selectedMap.id) {
                                        onTravelMap(selectedMap.id);
                                      }
                                      const res = onTalkQuestNpc?.(npc.id, act.questId);
                                      if (res) {
                                        setNpcDialogueReply({
                                          npcId: npc.id,
                                          npcName: npc.name,
                                          text: res.dialogueText ?? res.message,
                                          ok: res.ok,
                                        });
                                      }
                                    }}
                                    className="px-3 py-1.5 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114] rounded-xs cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    交谈推进
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                          {npcActions.length > 0 && (
                            <div className="space-y-2 pt-1">
                              {npcActions.map((act) => (
                                <div
                                  key={act.key}
                                  className="p-2.5 bg-[#141920] border border-[#C9A96E]/25 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                >
                                  <div className="space-y-0.5">
                                    <div className="text-xs font-semibold text-[#F5EFE3]">
                                      {act.title}
                                    </div>
                                    <div className="text-[11px] text-[#A8A090]">
                                      {act.disabled && act.disabledReason
                                        ? `条件未齐：${act.disabledReason}`
                                        : act.description}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={act.disabled}
                                    onClick={() => {
                                      if (state.currentMapId !== selectedMap.id) {
                                        onTravelMap(selectedMap.id);
                                      }
                                      const res = onNpcExplorationAction?.(
                                        npc.id,
                                        act.nodeId,
                                        act.kind as 'grant_item' | 'complete_dialogue' | 'handin_items'
                                      );
                                      if (res) {
                                        setNpcDialogueReply({
                                          npcId: npc.id,
                                          npcName: npc.name,
                                          text: res.dialogueText ?? res.message,
                                          ok: res.ok,
                                        });
                                      }
                                    }}
                                    className="px-3 py-1.5 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#232833] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    {act.buttonLabel}
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#E2C896] tracking-wider">
                  {selectedMap.isEndgameBossMap
                    ? `首领专属禁区 · ${selectedMap.bossRealmTierLabel ?? '高阶首领'}（按顺序逐一破关）`
                    : '区域怪物分布（点击即可开始自动挂机或挑战首领）'}
                </h3>
                <span className="text-xs text-[#A8A090]">
                  我的战力：<strong className="font-num text-[#E2C896]">{formatCompactCn(stats.combatPower)}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {monsters.map((mob) => {
                  const tierLabel =
                    mob.tier === 'boss'
                      ? mob.isSpecialBoss
                        ? '特殊首领'
                        : '首领'
                      : mob.tier === 'elite'
                        ? '精英'
                        : mob.tier === 'treasure'
                          ? '珍宝'
                          : '普通';
                  const tierColor =
                    mob.tier === 'boss'
                      ? 'text-[#E07A68]'
                      : mob.tier === 'elite'
                        ? 'text-[#E2C896]'
                        : mob.tier === 'treasure'
                          ? 'text-[#D3A6D8]'
                          : 'text-[#A8A090]';
                  const kills = state.codex.monsters[mob.id] ?? 0;
                  const avail = checkBossAvailability(state, mob);

                  return (
                    <div
                      key={mob.id}
                      className={`p-3.5 rounded-xs border flex flex-col justify-between gap-3 ${
                        !avail.available
                          ? 'bg-[#14171F] border-[#E8E2D5]/6 opacity-80'
                          : 'bg-[#1A1F29] border-[#E8E2D5]/8'
                      }`}
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-sm font-bold text-[#F5EFE3]">{mob.name}</span>
                            <span className={`text-xs font-medium ${tierColor}`}>{tierLabel}</span>
                            {mob.bossRealmLabel && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-[#26171A] border border-[#B84A39]/40 text-[#E08A7C] rounded-xs">
                                {mob.bossRealmLabel}
                              </span>
                            )}
                          </div>
                          <span className="font-num text-xs text-[#A8A090]">Lv.{mob.level}</span>
                        </div>
                        <p className="text-xs text-[#8E8677] mt-1">{mob.description}</p>
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#BDB5A5] font-num">
                          <span>HP {formatCompactCn(mob.hp)}</span>
                          <span>攻 {formatCompactCn(mob.atk)}</span>
                          <span>防 {formatCompactCn(mob.def)}</span>
                          <span>已击杀 {kills}</span>
                          {getEffectiveRespawnSec(mob) >= 60 && (
                            <span className="text-[#E2C896]">
                              刷新 {Math.round(getEffectiveRespawnSec(mob) / 60)}分
                              {(state.settings.gameSpeed ?? 1) > 1
                                ? `(${state.settings.gameSpeed}X加速)`
                                : ''}
                            </span>
                          )}
                        </div>
                        {state.devModeUnlocked &&
                          (mob.ignoreDefRate || mob.ignoreDodgeRate || mob.critDmgReduction) && (
                            <div
                              data-testid={`dev-hidden-stats-${mob.id}`}
                              className="mt-1 text-[11px] font-num text-[#D3A6D8]"
                            >
                              [开发透视] 无视防 {((mob.ignoreDefRate ?? 0) * 100).toFixed(0)}% · 无视闪{' '}
                              {((mob.ignoreDodgeRate ?? 0) * 100).toFixed(0)}% · 暴伤减免{' '}
                              {((mob.critDmgReduction ?? 0) * 100).toFixed(0)}%
                            </div>
                          )}
                        <div className="mt-1.5 text-[11px] text-[#8E8677]">
                          主要掉落：
                          {mob.drops
                            .slice(0, 3)
                            .map((d) => getDisplayItem(state, d.itemId)?.name ?? d.itemId)
                            .join('、')}
                        </div>
                        {!avail.available && avail.reason && (
                          <div className="mt-1.5 text-[11px] text-[#E07A68]">{avail.reason}</div>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!avail.available}
                          onClick={() => onStartCombat(selectedMap.id, mob.id, mob.tier !== 'boss' || !mob.respawnSec)}
                          className={`flex-1 py-2 text-xs font-semibold rounded-xs transition-colors cursor-pointer disabled:bg-[#232833] disabled:text-[#6E685D] disabled:cursor-not-allowed ${
                            mob.tier === 'boss'
                              ? 'bg-[#B84A39] hover:bg-[#CC5A48] text-[#F5EFE3]'
                              : 'bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317]'
                          }`}
                        >
                          {!avail.available
                            ? avail.respawnRemainingSec
                              ? `重生冷却中 (${formatCountdownMmSs(avail.respawnRemainingSec)}${
                                  (state.settings.gameSpeed ?? 1) > 1
                                    ? ` · ${state.settings.gameSpeed}X`
                                    : ''
                                })`
                              : '前置首领未破'
                            : mob.tier === 'boss'
                              ? '挑战首领'
                              : '开始自动挂机'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Map-Level Historical Clues & Interactive Legend Character Visits */}
          {isUnlocked && (mapClues.length > 0 || mapCharacters.length > 0) && (
            <div className="pt-4 border-t border-[#E8E2D5]/10 space-y-4">
              {mapClues.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#D3A6D8] tracking-wider">
                    区域异象与历史伏笔（抵达本地图实地交互勘察可获随机机缘）
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {mapClues.map(({ clue, discovered, accepted, canExplore }) => (
                      <div
                        key={clue.id}
                        data-testid={`map-clue-${clue.id}`}
                        className={`p-3 rounded-xs border flex flex-col justify-between gap-2 ${
                          accepted && !discovered
                            ? 'bg-[#211C29] border-[#D3A6D8]/60'
                            : 'bg-[#181B24] border-[#D3A6D8]/25'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#F5EFE3]">{clue.title}</span>
                            <span
                              className={`text-[11px] font-semibold ${
                                discovered
                                  ? 'text-[#67B996]'
                                  : accepted
                                    ? 'text-[#D3A6D8]'
                                    : 'text-[#E2C896]'
                              }`}
                            >
                              {discovered ? '已勘破' : accepted ? '已接取·待实地交互' : '可实地勘察'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#A8A090] mt-1 leading-relaxed">
                            {discovered ? clue.discoveryText : clue.shortHint}
                          </p>
                        </div>
                        {!discovered ? (
                          <button
                            type="button"
                            disabled={!canExplore}
                            onClick={() => {
                              if (state.currentMapId !== selectedMap.id) {
                                onTravelMap(selectedMap.id);
                              }
                              onExploreClue(clue.id);
                            }}
                            className="self-start px-3 py-1.5 text-[11px] font-semibold rounded-xs bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#232833] disabled:text-[#6E685D] text-[#111317] cursor-pointer whitespace-nowrap"
                          >
                            {canExplore
                              ? '实地勘察异象（触发随机机缘）'
                              : `需 ${getRealmByIndex(clue.minRealmIndex).majorName}`}
                          </button>
                        ) : clue.pressureCharacterId ? (
                          <button
                            type="button"
                            onClick={() => onExploreClue(clue.id)}
                            className="self-start px-3 py-1 text-[11px] border border-[#B84A39]/45 text-[#E08A7C] hover:bg-[#B84A39]/15 rounded-xs cursor-pointer whitespace-nowrap"
                          >
                            再度感应深处气息
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {mapCharacters.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#C9A96E] tracking-wider">
                    此地现身之古史人物（实地拜访可触发对应境界讨伐支线）
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {mapCharacters.map(({ profile, powerGap, isPrimaryHere }) => {
                      const charId = profile.definition.id;
                      const sideQ = state.lore.characterSideQuests?.[charId];
                      const readyToClaim =
                        sideQ && sideQ.status !== 'claimed' && sideQ.currentKills >= sideQ.requiredKills;
                      return (
                        <div
                          key={charId}
                          data-testid={`map-legend-char-${charId}`}
                          className={`p-3 rounded-xs border space-y-2 ${
                            powerGap.suppressed
                              ? 'bg-[#221518] border-[#B84A39]/50'
                              : 'bg-[#1A1F29] border-[#C9A96E]/35'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-bold text-[#F5EFE3]">
                              {profile.stageContent.displayName}
                            </span>
                            <span className="text-[11px] text-[#C9A96E]">
                              {powerGap.suppressed ? '威压不可探' : profile.stageContent.title}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#A8A090] leading-relaxed">
                            {profile.stageContent.summary}
                          </p>
                          {sideQ && (
                            <div className="p-2 bg-[#131720] border border-[#C9A96E]/25 rounded-xs text-[11px] space-y-1">
                              <div className="flex justify-between font-semibold text-[#E2C896]">
                                <span>{sideQ.title}</span>
                                <span className="font-num">
                                  {sideQ.status === 'claimed'
                                    ? '已交付'
                                    : `${sideQ.currentKills}/${sideQ.requiredKills}`}
                                </span>
                              </div>
                              <div className="text-[#A8A090]">{sideQ.description}</div>
                            </div>
                          )}
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => onInteractCharacter(charId)}
                              className={`px-2.5 py-1 text-[11px] font-semibold rounded-xs border cursor-pointer ${
                                powerGap.suppressed
                                  ? 'bg-[#2A181B] border-[#B84A39]/50 text-[#E08A7C]'
                                  : 'bg-[#1E2532] border-[#C9A96E]/40 text-[#E2C896] hover:bg-[#C9A96E] hover:text-[#111317]'
                              }`}
                            >
                              {powerGap.suppressed ? '神识远探' : '对话感应'}
                            </button>
                            {isPrimaryHere && !powerGap.suppressed && !sideQ && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (state.currentMapId !== selectedMap.id) {
                                    onTravelMap(selectedMap.id);
                                  }
                                  onStartCharacterVisitQuest?.(charId);
                                }}
                                className="px-2.5 py-1 text-[11px] font-semibold rounded-xs bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] cursor-pointer"
                              >
                                拜访接取试炼支线
                              </button>
                            )}
                            {sideQ && sideQ.status === 'active' && !readyToClaim && (
                              <button
                                type="button"
                                onClick={() =>
                                  onStartCombat(sideQ.targetMapId, sideQ.targetMonsterId, true)
                                }
                                className="px-2.5 py-1 text-[11px] font-semibold rounded-xs bg-[#B84A39] hover:bg-[#CC5A48] text-[#F5EFE3] cursor-pointer"
                              >
                                前往讨伐【{sideQ.targetMonsterName}】
                              </button>
                            )}
                            {readyToClaim && (
                              <button
                                type="button"
                                onClick={() => {
                                  const targetMapId = profile.definition.primaryMapId;
                                  if (state.currentMapId !== targetMapId) {
                                    onTravelMap(targetMapId);
                                  }
                                  onClaimCharacterVisitQuest?.(charId);
                                }}
                                className="px-2.5 py-1 text-[11px] font-semibold rounded-xs bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114] cursor-pointer"
                              >
                                {isPrimaryHere
                                  ? '交付支线领奖'
                                  : `前往【${getDisplayMap(state, profile.definition.primaryMapId).name}】交付领奖`}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
