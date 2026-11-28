import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  Flag,
  Hammer,
  Lock,
  MapPin,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Users,
} from 'lucide-react';
import { ITEMS } from '../game/data/items';
import { SKILLS } from '../game/data/skills';
import {
  ANCIENT_FRONTLINE_FORMATIONS,
  BORDERLAND_WAR_CAMPAIGNS,
  IMPERIAL_PASS_SHOP_ITEMS,
  IMPERIAL_PASS_ZONES,
  ORIGINAL_IMPERIAL_CITY_STAGES,
  SEVEN_KINGS_OLD_CITIES_ARCHIVE,
  SIN_BLOOD_TRUTH_STAGES,
  XIANGU_REMNANT_CLANS,
} from '../game/data/nineHeavensSystemsData';
import {
  VOLUME5_MAPS,
  VOLUME5_NPCS,
  VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID,
} from '../game/data/nineHeavensWorldData';
import { formatCompactCn } from '../game/format';
import { getItemCount } from '../game/systems/inventorySystem';
import {
  checkNineHeavensEntry,
  ensureNineHeavensState,
  getNineHeavensAtlasSummary,
  getRepairedFormationsDefenseBonus,
  getVolume5CompletionChecklist,
  isOriginalImperialCityDiscovered,
  REMNANT_ATTITUDE_META,
} from '../game/systems/nineHeavensSystem';
import { BorderlandTacticId, GameState, RemnantClanActionId } from '../game/types';

type NineHeavensTab =
  | 'atlas'
  | 'remnants'
  | 'frontline'
  | 'citadel'
  | 'campaigns'
  | 'oic_lore';

interface NineHeavensViewProps {
  state: GameState;
  onEnterNineHeavens: () => void;
  onTravelMap: (mapId: string) => void;
  onOpenExplorationMap: (mapId: string) => void;
  onRemnantAction: (clanId: string, actionId: RemnantClanActionId) => void;
  onRemnantDialogue: (clanId: string, choiceId: string) => void;
  onRepairFormation: (formationId: string) => void;
  onQualifyImperialPass: () => void;
  onVisitCitadelZone: (zoneId: string) => void;
  onBuyImperialShop: (shopItemId: string) => void;
  onRunCampaign: (campaignId: string, tactic: BorderlandTacticId) => void;
  onAdvanceOicStage: () => void;
  onInteractMeng: () => void;
  onInteractShiHao: () => void;
  onProbeExoticKing: (king: 'anlan' | 'yutuo') => void;
}

const REMNANT_ACTIONS: { id: RemnantClanActionId; label: string }[] = [
  { id: 'locate_settlement', label: '探访聚居地' },
  { id: 'investigate_buried_history', label: '调查掩埋历史' },
  { id: 'recover_genealogy', label: '寻回失落族谱' },
  { id: 'repair_altar', label: '修复古老祭坛' },
  { id: 'decipher_stele', label: '解读残缺碑文' },
  { id: 'restore_heritage', label: '寻回失落传承' },
];

const TACTIC_OPTIONS: { id: BorderlandTacticId; label: string; hint: string }[] = [
  { id: 'assault', label: '锋矢突击', hint: '克制偏师与追猎' },
  { id: 'fortify', label: '固守护援', hint: '护送运输与救援' },
  { id: 'maneuver', label: '轻骑游弋', hint: '夜巡城墙与侦查' },
  { id: 'formation', label: '阵纹协同', hint: '抢修阵眼与拓碑' },
];

export const NineHeavensView: React.FC<NineHeavensViewProps> = ({
  state,
  onEnterNineHeavens,
  onTravelMap,
  onOpenExplorationMap,
  onRemnantAction,
  onRemnantDialogue,
  onRepairFormation,
  onQualifyImperialPass,
  onVisitCitadelZone,
  onBuyImperialShop,
  onRunCampaign,
  onAdvanceOicStage,
  onInteractMeng,
  onInteractShiHao,
  onProbeExoticKing,
}) => {
  const [subTab, setSubTab] = useState<NineHeavensTab>('atlas');
  const [selectedClanId, setSelectedClanId] = useState<string>(XIANGU_REMNANT_CLANS[0].id);
  const [selectedTactics, setSelectedTactics] = useState<Record<string, BorderlandTacticId>>({});

  const nh = ensureNineHeavensState(state);
  const entryCheck = checkNineHeavensEntry(state);
  const entered = Boolean(nh.enteredAt);
  const atlasBranches = getNineHeavensAtlasSummary(state);
  const checklist = getVolume5CompletionChecklist(state);
  const oicDiscovered = isOriginalImperialCityDiscovered(state);
  const formationBonusPct = Math.round(getRepairedFormationsDefenseBonus(state) * 100);

  const selectedClan =
    XIANGU_REMNANT_CLANS.find((c) => c.id === selectedClanId) ?? XIANGU_REMNANT_CLANS[0];
  const selectedClanProg = nh.remnantClans[selectedClan.id];
  const selectedAttitudeMeta =
    REMNANT_ATTITUDE_META[selectedClanProg?.attitude ?? selectedClan.initialAttitude];

  return (
    <div className="space-y-4 pb-8" data-testid="nine-heavens-view">
      {/* Header Banner */}
      <div className="rounded-xs border border-[#C9A96E]/40 bg-gradient-to-br from-[#18161B] via-[#131720] to-[#1D1517] p-4 shadow-lg">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-xs bg-[#B84A39]/25 border border-[#B84A39]/50 px-2 py-0.5 text-[11px] font-semibold text-[#F0A496]">
                第五卷 · 独立 Mod 专属篇章
              </span>
              <span className="rounded-xs bg-[#C9A96E]/15 border border-[#C9A96E]/35 px-2 py-0.5 text-[11px] text-[#E2C896]">
                边荒帝关前奏（不提前开放异域主力）
              </span>
            </div>
            <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3] mt-1.5">
              九天十地 · 边荒帝关前奏
            </h1>
            <p className="text-xs text-[#BDB5A5] mt-1 max-w-3xl leading-relaxed">
              自三千道州走向宏阔九天十地：探访仙古遗民与罪血秘史、修补边荒古代阵线、进驻帝关参与单人边荒防御战役，并循六阶段隐藏线索叩开独立尘封于大漠深处的原始帝城外围遗迹。
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-num text-xs shrink-0">
            <div className="px-3 py-2 bg-[#141821] border border-[#E8E2D5]/10 rounded-xs">
              <div className="text-[10px] text-[#8E8677]">本卷进度</div>
              <div className="text-sm font-bold text-[#E2C896]">
                {checklist.completedCount}/{checklist.totalCount}
              </div>
            </div>
            <div className="px-3 py-2 bg-[#141821] border border-[#E8E2D5]/10 rounded-xs">
              <div className="text-[10px] text-[#8E8677]">罪血古史</div>
              <div className="text-sm font-bold text-[#F0A496]">{nh.sinBloodTruthStage}/4 阶</div>
            </div>
            <div className="px-3 py-2 bg-[#141821] border border-[#E8E2D5]/10 rounded-xs">
              <div className="text-[10px] text-[#8E8677]">帝关贡献</div>
              <div className="text-sm font-bold text-[#67B996]">
                {formatCompactCn(nh.imperialContribution)}
              </div>
            </div>
            <div className="px-3 py-2 bg-[#141821] border border-[#E8E2D5]/10 rounded-xs">
              <div className="text-[10px] text-[#8E8677]">阵线护阵</div>
              <div className="text-sm font-bold text-[#89C2E8]">+{formationBonusPct}%</div>
            </div>
          </div>
        </div>

        {/* Entry Gate Card */}
        {!entered && (
          <div className="mt-4 p-3.5 bg-[#12151C] border border-[#C9A96E]/35 rounded-xs space-y-3">
            <div className="text-xs font-semibold text-[#E2C896]">
              开启第五卷《九天十地·边荒帝关前奏》前置核验：
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              {entryCheck.checks.map((c) => (
                <div
                  key={c.label}
                  className={`p-2.5 rounded-xs border ${
                    c.met
                      ? 'bg-[#15221D] border-[#4C9A7A]/40 text-[#9AD9BC]'
                      : 'bg-[#1D1617] border-[#B84A39]/35 text-[#E8A598]'
                  }`}
                >
                  <div className="font-semibold">
                    {c.met ? '✓ ' : '✗ '}
                    {c.label}
                  </div>
                  <div className="text-[11px] opacity-85 mt-0.5">{c.detail}</div>
                </div>
              ))}
            </div>
            <button
              type="button"
              data-testid="btn-enter-nine-heavens"
              onClick={onEnterNineHeavens}
              className="px-4 py-2 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] text-xs font-bold rounded-xs cursor-pointer"
            >
              承接书院密令 · 踏入九天十地边荒前奏
            </button>
          </div>
        )}

        {nh.lastActionNote && (
          <div className="mt-3 px-3 py-2 bg-[#11151C] border-l-2 border-[#C9A96E] text-xs text-[#D6CEBE]">
            {nh.lastActionNote}
          </div>
        )}
      </div>

      {/* Sub-tab Strip */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E8E2D5]/10 pb-2">
        {(
          [
            { id: 'atlas', label: '九天星图与总纲', icon: Compass },
            { id: 'remnants', label: '仙古遗民与罪血', icon: Users },
            { id: 'frontline', label: '边荒古代阵线', icon: Hammer },
            { id: 'citadel', label: '帝关据点与贡献', icon: Shield },
            { id: 'campaigns', label: '单人边荒战役', icon: Swords },
            { id: 'oic_lore', label: '原始帝城与古史人物', icon: ScrollText },
          ] as { id: NineHeavensTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`nh-tab-${tab.id}`}
              onClick={() => setSubTab(tab.id)}
              className={`px-3 py-1.5 text-xs rounded-xs border flex items-center gap-1.5 cursor-pointer transition-colors ${
                active
                  ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                  : 'bg-[#151921] text-[#BDB5A5] border-[#E8E2D5]/10 hover:border-[#C9A96E]/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================ */}
      {/* TAB 1: Macro World Atlas + 10-Point Completion Checklist         */}
      {/* ================================================================ */}
      {subTab === 'atlas' && (
        <div className="space-y-4" data-testid="nh-panel-atlas">
          <div className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                九天十地宏观星图层级（架构校正）
              </h2>
              <span className="text-[11px] text-[#8E8677]">
                三千道州归属十地 · 帝关 / 原始帝城 / 七王旧城 / 古战场严格分立
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {atlasBranches.map((branch) => (
                <div
                  key={branch.id}
                  className={`p-3.5 rounded-xs border space-y-2 ${
                    branch.status === 'mist'
                      ? 'bg-[#12151C] border-[#E8E2D5]/10'
                      : branch.status === 'hidden_until_discovered' && !branch.visible
                        ? 'bg-[#12141A] border-[#9E7AC4]/25'
                        : 'bg-[#181D27] border-[#C9A96E]/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold text-sm text-[#F5EFE3]">
                      {branch.status === 'hidden_until_discovered' && !branch.visible
                        ? '？？？ · 荒漠深处未知古老遗迹（未发现）'
                        : branch.name}
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-xs bg-[#11141A] text-[#A8A090]">
                      {branch.status === 'mist'
                        ? '迷雾坐标'
                        : branch.status === 'hidden_until_discovered'
                          ? branch.visible
                            ? '独立坐标已显'
                            : '六阶段隐藏'
                          : '已纳星图'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#C9A96E]">
                    {branch.status === 'hidden_until_discovered' && !branch.visible
                      ? '初期地图菜单不予泄露——请自帝关古碑、仙古遗民族谱与古战场逐步追寻线索。'
                      : branch.subtitle}
                  </div>
                  <p className="text-xs text-[#BDB5A5] leading-relaxed">
                    {branch.status === 'hidden_until_discovered' && !branch.visible
                      ? '传闻在现世帝关更深远的荒漠尽头，埋藏着一段被正史抹去的旧城坐标……'
                      : branch.description}
                  </p>

                  {branch.mistCoordinates && branch.mistCoordinates.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                      {branch.mistCoordinates.map((mc) => (
                        <div
                          key={mc.id}
                          className="px-2.5 py-1.5 bg-[#0F1218] border border-[#E8E2D5]/8 rounded-xs text-[11px]"
                        >
                          <div className="text-[#D6CEBE] font-medium flex items-center gap-1">
                            <Lock className="w-3 h-3 text-[#8E8677]" />
                            {mc.name}
                          </div>
                          <div className="text-[10px] text-[#7F796E] mt-0.5">{mc.loreNote}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {branch.visible && branch.maps.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {branch.maps.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => (m.unlocked ? onTravelMap(m.id) : onOpenExplorationMap(m.id))}
                          className={`px-2.5 py-1 text-[11px] rounded-xs border cursor-pointer flex items-center gap-1 ${
                            m.unlocked
                              ? 'bg-[#1D2430] text-[#E2C896] border-[#C9A96E]/40 hover:bg-[#252E3D]'
                              : 'bg-[#12151B] text-[#7A746A] border-[#E8E2D5]/10'
                          }`}
                        >
                          <MapPin className="w-3 h-3" />
                          <span>{m.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Independent Seven Kings Archive note */}
            {SEVEN_KINGS_OLD_CITIES_ARCHIVE.map((arch) => (
              <div
                key={arch.id}
                className="p-3 bg-[#12151C] border border-[#C9A96E]/25 rounded-xs text-xs space-y-1"
              >
                <div className="font-semibold text-[#E2C896]">{arch.title}</div>
                <div className="text-[#BDB5A5]">{arch.distinctionNote}</div>
                <div className="text-[#9AD9BC]">{arch.recordSummary}</div>
              </div>
            ))}
          </div>

          {/* 10-Step Completion Checklist + Next Volume Teaser */}
          <div className="p-4 bg-[#151921] border border-[#4C9A7A]/30 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-[#7EC8A7]">
                第五卷核心主线完成清单（{checklist.completedCount}/{checklist.totalCount}）
              </h2>
              <span className="text-xs text-[#E2C896]">
                {nh.volume6GatewayUnlocked
                  ? `✓ 已开启后续前奏：${checklist.nextVolumeLabel}`
                  : `完成后开启：${checklist.nextVolumeLabel}`}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
              {checklist.items.map((item) => (
                <div
                  key={item.id}
                  className={`p-2.5 rounded-xs border flex items-start justify-between gap-2 ${
                    item.done
                      ? 'bg-[#15221D] border-[#4C9A7A]/40 text-[#BCE8D2]'
                      : 'bg-[#12161E] border-[#E8E2D5]/8 text-[#A8A090]'
                  }`}
                >
                  <div>
                    <div className="font-semibold flex items-center gap-1.5">
                      {item.done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#67B996]" />
                      ) : (
                        <Flag className="w-3.5 h-3.5 text-[#8E8677]" />
                      )}
                      <span>{item.label}</span>
                    </div>
                    <div className="text-[11px] opacity-80 mt-0.5 pl-5">{item.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 2: Xiangu Remnant Clans & 4-Stage Sin-Blood Truth            */}
      {/* ================================================================ */}
      {subTab === 'remnants' && (
        <div className="space-y-4" data-testid="nh-panel-remnants">
          {/* Sin-Blood 4-stage progressive truth */}
          <div className="p-4 bg-[#151921] border border-[#B84A39]/35 rounded-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-title text-base font-bold text-[#F0A496]">
                罪血与边荒七王历史真相（渐进揭示 {nh.sinBloodTruthStage}/4）
              </h2>
              <span className="text-[11px] text-[#8E8677]">严禁初入即剧透，需借石碑与族谱步步查证</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {SIN_BLOOD_TRUTH_STAGES.map((st) => {
                const unlocked = nh.sinBloodTruthStage >= st.stage;
                return (
                  <div
                    key={st.stage}
                    className={`p-3 rounded-xs border text-xs space-y-1 ${
                      unlocked
                        ? 'bg-[#1E1719] border-[#B84A39]/45 text-[#F5EFE3]'
                        : 'bg-[#12151B] border-[#E8E2D5]/8 text-[#787266]'
                    }`}
                  >
                    <div className="font-semibold">
                      {unlocked ? '✓ ' : '🔒 '}
                      {st.title}
                    </div>
                    <p className="leading-relaxed">
                      {unlocked ? st.summary : `【尚未查明】推进条件：${st.unlockHint}`}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4 Remnant Clans */}
          <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4">
            <div className="space-y-2">
              {XIANGU_REMNANT_CLANS.map((clan) => {
                const prog = nh.remnantClans[clan.id];
                const att = REMNANT_ATTITUDE_META[prog?.attitude ?? clan.initialAttitude];
                const active = selectedClan.id === clan.id;
                return (
                  <button
                    key={clan.id}
                    type="button"
                    data-testid={`clan-select-${clan.id}`}
                    onClick={() => setSelectedClanId(clan.id)}
                    className={`w-full p-3 text-left rounded-xs border cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#1F2430] border-[#C9A96E] text-[#F5EFE3]'
                        : 'bg-[#151921] border-[#E8E2D5]/10 text-[#BDB5A5] hover:border-[#C9A96E]/45'
                    }`}
                  >
                    <div className="text-xs font-bold">{clan.name}</div>
                    <div className="flex items-center justify-between text-[11px] mt-1">
                      <span className={att.colorClass}>{att.label}</span>
                      <span className="font-num text-[#E2C896]">信任 {prog?.trust ?? 0}/100</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-4 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E8E2D5]/10 pb-3">
                <div>
                  <h3 className="font-serif-title text-lg font-bold text-[#F5EFE3]">
                    {selectedClan.name}
                  </h3>
                  <div className="text-xs text-[#A8A090] mt-0.5">
                    聚居地：{selectedClan.settlementName} · 遗迹：{selectedClan.ruinSiteName}
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div className={`font-bold ${selectedAttitudeMeta.colorClass}`}>
                    态度：{selectedAttitudeMeta.label}
                  </div>
                  <div className="font-num text-[#E2C896]">
                    信任度：{selectedClanProg?.trust ?? 0} / 100
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 bg-[#12161E] rounded-xs">
                  <div className="text-[#8E8677]">古老族谱</div>
                  <div className="text-[#E2C896] font-medium mt-0.5">
                    {selectedClan.genealogyTitle}{' '}
                    {selectedClanProg?.genealogyRecovered ? '（已寻回）' : '（失落中）'}
                  </div>
                </div>
                <div className="p-2.5 bg-[#12161E] rounded-xs">
                  <div className="text-[#8E8677]">血脉传承与专属功法</div>
                  <div className="text-[#7EC8A7] mt-0.5">
                    {selectedClan.bloodlineHeritage} · {selectedClan.exclusiveTechniqueHint}
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#D6CEBE] leading-relaxed">{selectedClan.historicalMemory}</p>

              {/* 6 Remnant Actions */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#E2C896]">遗民探索与援助行动：</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {REMNANT_ACTIONS.map((act) => {
                    const done = selectedClanProg?.completedActions.includes(act.id);
                    return (
                      <button
                        key={act.id}
                        type="button"
                        data-testid={`clan-action-${selectedClan.id}-${act.id}`}
                        disabled={!entered || done}
                        onClick={() => onRemnantAction(selectedClan.id, act.id)}
                        className={`px-3 py-2 text-xs rounded-xs border text-left cursor-pointer ${
                          done
                            ? 'bg-[#15221D] border-[#4C9A7A]/40 text-[#7EC8A7] cursor-default'
                            : 'bg-[#1B202B] border-[#C9A96E]/35 text-[#F5EFE3] hover:bg-[#232A38] disabled:opacity-50'
                        }`}
                      >
                        {done ? '✓ ' : '▸ '}
                        {act.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stance Dialogue (Non-Softlock) */}
              <div className="p-3 bg-[#12151C] border border-[#C9A96E]/25 rounded-xs space-y-2.5">
                <div className="text-xs font-semibold text-[#E2C896]">
                  族群立场对话（防卡关保障：失言绝不永久锁死主线）
                </div>
                <p className="text-xs text-[#D6CEBE] italic">{selectedClan.stanceDialoguePrompt}</p>
                <div className="space-y-1.5">
                  {selectedClan.stanceChoices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      data-testid={`clan-dialogue-${ch.id}`}
                      disabled={!entered}
                      onClick={() => onRemnantDialogue(selectedClan.id, ch.id)}
                      className="w-full p-2.5 bg-[#191E28] hover:bg-[#212836] border border-[#E8E2D5]/12 rounded-xs text-left text-xs cursor-pointer disabled:opacity-50"
                    >
                      <div className="font-semibold text-[#F5EFE3]">{ch.label}</div>
                      <div className="text-[11px] text-[#9A9284] mt-0.5">{ch.detail}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 3: Borderland Regions & 5 Ancient Frontline Formations       */}
      {/* ================================================================ */}
      {subTab === 'frontline' && (
        <div className="space-y-4" data-testid="nh-panel-frontline">
          <div className="p-4 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                  古代阵线修复体系（已修 {nh.repairedFormations.length}/{ANCIENT_FRONTLINE_FORMATIONS.length} · 战役护阵 +{formationBonusPct}%）
                </h2>
                <p className="text-xs text-[#A8A090] mt-0.5">
                  联动采矿、锻造、炼丹与炼器技能（技能达标时材料消耗减半，绝不强制满级卡关）。
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenExplorationMap('v5_ancient_frontline')}
                className="px-3 py-1.5 text-xs bg-[#1C2330] border border-[#C9A96E]/40 text-[#E2C896] rounded-xs cursor-pointer"
              >
                前往古代阵线古迹探索
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ANCIENT_FRONTLINE_FORMATIONS.map((form) => {
                const repaired = nh.repairedFormations.includes(form.id);
                const curSkLv = state.skills[form.recommendedSkillId]?.level ?? 1;
                const discount = curSkLv >= form.recommendedSkillLevel;
                return (
                  <div
                    key={form.id}
                    className={`p-3.5 rounded-xs border space-y-2 ${
                      repaired
                        ? 'bg-[#15221D] border-[#4C9A7A]/45'
                        : 'bg-[#181D27] border-[#E8E2D5]/12'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] px-1.5 py-0.5 bg-[#12151C] text-[#E2C896] rounded-xs mr-1.5">
                          {form.categoryLabel}
                        </span>
                        <span className="text-sm font-bold text-[#F5EFE3]">{form.name}</span>
                      </div>
                      <span className="text-xs font-num text-[#67B996]">
                        +{Math.round(form.defenseBonusPct * 100)}% 防线
                      </span>
                    </div>
                    <p className="text-xs text-[#BDB5A5]">{form.description}</p>
                    <div className="text-[11px] text-[#9A9284]">
                      技能联动：{SKILLS[form.recommendedSkillId]?.name} Lv.{form.recommendedSkillLevel}{' '}
                      {discount ? '（已达标 · 材料减半！）' : `（当前 Lv.${curSkLv} · 仍可全材修复）`}
                    </div>
                    <div className="flex flex-wrap gap-2 text-[11px] font-num">
                      {form.requiredItems.map((req) => {
                        const need = discount ? Math.max(1, Math.ceil(req.count * 0.5)) : req.count;
                        const owned = getItemCount(state, req.itemId);
                        return (
                          <span
                            key={req.itemId}
                            className={`px-2 py-0.5 rounded-xs border ${
                              owned >= need
                                ? 'border-[#4C9A7A]/40 text-[#9AD9BC]'
                                : 'border-[#B84A39]/40 text-[#E8A598]'
                            }`}
                          >
                            {ITEMS[req.itemId]?.name ?? req.itemId} {owned}/{need}
                          </span>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      data-testid={`repair-formation-${form.id}`}
                      disabled={!entered || repaired}
                      onClick={() => onRepairFormation(form.id)}
                      className={`w-full py-1.5 text-xs font-semibold rounded-xs cursor-pointer ${
                        repaired
                          ? 'bg-[#1C3329] text-[#7EC8A7] cursor-default'
                          : 'bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] disabled:opacity-50'
                      }`}
                    >
                      {repaired ? '✓ 阵纹已修复稳固' : `修复阵法（贡献 +${form.rewardContribution}）`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 4: Imperial Pass Citadel — 8 Zones, 7 NPCs & Contribution Shop */}
      {/* ================================================================ */}
      {subTab === 'citadel' && (
        <div className="space-y-4" data-testid="nh-panel-citadel">
          {!nh.imperialPassQualified ? (
            <div className="p-4 bg-[#1B1719] border border-[#C9A96E]/45 rounded-xs space-y-3">
              <div className="font-serif-title text-base font-bold text-[#E2C896]">
                申领【帝关正式通行资格】
              </div>
              <p className="text-xs text-[#D6CEBE] leading-relaxed">
                完成任意边荒前奏功绩（推进罪血古史至第 2 阶、完成古战场拼接解谜、修复至少 1 座古代阵线、或击败边荒先锋统领）即可核验通行令，正式进驻帝关八大区域与任务大殿。
              </p>
              <button
                type="button"
                data-testid="btn-qualify-imperial-pass"
                disabled={!entered}
                onClick={onQualifyImperialPass}
                className="px-4 py-2 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] text-xs font-bold rounded-xs cursor-pointer disabled:opacity-50"
              >
                核验边荒功绩 · 领取帝关通行资格
              </button>
            </div>
          ) : (
            <>
              {/* 8 Imperial Pass Zones */}
              <div className="p-4 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                      帝关八大核心区域（独立探索度 {nh.imperialPassExplorationPct}% · 绝非普通城镇）
                    </h2>
                    <div className="text-[11px] text-[#8E8677] mt-0.5">
                      当前帝关贡献：<strong className="font-num text-[#67B996]">{nh.imperialContribution}</strong> · 累计贡献 {nh.totalContributionEarned} · 守军物资储备 {nh.garrisonSupplyReserve}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTravelMap('v5_imperial_pass_citadel')}
                    className="px-3 py-1.5 text-xs bg-[#1E2532] border border-[#C9A96E]/40 text-[#E2C896] rounded-xs cursor-pointer"
                  >
                    前往帝关地图（查看 7 位职能 NPC）
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {IMPERIAL_PASS_ZONES.map((z) => {
                    const visited = nh.visitedCitadelZones.includes(z.id);
                    return (
                      <div
                        key={z.id}
                        className={`p-3 rounded-xs border flex flex-col justify-between gap-2 ${
                          visited
                            ? 'bg-[#17211E] border-[#4C9A7A]/40'
                            : 'bg-[#181D27] border-[#E8E2D5]/12'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="text-[10px] text-[#C9A96E]">{z.roleLabel}</div>
                          <div className="text-sm font-bold text-[#F5EFE3]">{z.name}</div>
                          <p className="text-[11px] text-[#BDB5A5] leading-relaxed">
                            {z.description}
                          </p>
                          <div className="text-[10px] text-[#8E8677]">
                            驻守：{z.npcIds.map((id) => VOLUME5_NPCS[id]?.name ?? id).join('、')}
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid={`visit-zone-${z.id}`}
                          onClick={() => onVisitCitadelZone(z.id)}
                          className="w-full py-1.5 text-xs bg-[#212836] hover:bg-[#2B3446] border border-[#C9A96E]/35 text-[#E2C896] rounded-xs cursor-pointer"
                        >
                          {visited ? '再次巡视（防刷递减）' : `首次勘察（贡献 +${z.rewardContribution}）`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Imperial Pass Contribution Shop */}
              <div className="p-4 bg-[#151921] border border-[#4C9A7A]/30 rounded-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif-title text-base font-bold text-[#7EC8A7]">
                    帝关贡献兑换库（补给 / 特殊材料 / 残篇功法 / 调查道具 / 专属称号）
                  </h2>
                  <span className="text-[11px] text-[#8E8677]">
                    严守平衡规则：绝不直接兑换顶级大帝级传承
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {IMPERIAL_PASS_SHOP_ITEMS.map((item) => {
                    const bought = nh.purchasedShopCounts[item.id] ?? 0;
                    const maxed = item.maxPurchases !== undefined && bought >= item.maxPurchases;
                    return (
                      <div
                        key={item.id}
                        className="p-3 bg-[#181D27] border border-[#E8E2D5]/10 rounded-xs flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-[#F5EFE3]">{item.name}</span>
                            <span className="font-num text-xs text-[#E2C896]">
                              {item.costContribution} 贡献
                            </span>
                          </div>
                          <p className="text-[11px] text-[#A8A090] mt-1">{item.description}</p>
                        </div>
                        <button
                          type="button"
                          data-testid={`dg-shop-${item.id}`}
                          disabled={maxed || nh.imperialContribution < item.costContribution}
                          onClick={() => onBuyImperialShop(item.id)}
                          className="w-full py-1.5 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5BB08D] text-[#0E1311] rounded-xs cursor-pointer disabled:opacity-45"
                        >
                          {maxed
                            ? '已达兑换上限'
                            : item.maxPurchases
                              ? `兑换 (${bought}/${item.maxPurchases})`
                              : '立即兑换'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 5: 8 Solo Borderland Defense Campaigns                       */}
      {/* ================================================================ */}
      {subTab === 'campaigns' && (
        <div className="space-y-4" data-testid="nh-panel-campaigns">
          {nh.lastCampaignReport && (
            <div
              className={`p-3.5 rounded-xs border text-xs space-y-1 ${
                nh.lastCampaignReport.won
                  ? 'bg-[#15221D] border-[#4C9A7A]/50 text-[#BCE8D2]'
                  : 'bg-[#241618] border-[#B84A39]/50 text-[#F2B5A9]'
              }`}
            >
              <div className="font-bold">
                最近战报：{nh.lastCampaignReport.campaignName} ·{' '}
                {nh.lastCampaignReport.won ? '战役告捷' : '安全撤离'}
              </div>
              <p>{nh.lastCampaignReport.narrative}</p>
            </div>
          )}

          <div className="p-4 bg-[#151921] border border-[#B84A39]/30 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-title text-base font-bold text-[#F0A496]">
                  单人边荒防御战役（8 大战役类型 · NPC守军协同 · 失败安全恢复不卡主线）
                </h2>
                <p className="text-xs text-[#A8A090] mt-0.5">
                  仅限边荒前奏与局部冲突（绝无安澜/俞陀），五大战斗流派均可凭战术搭配与阵线加成分路破敌。
                </p>
              </div>
              <span className="text-xs font-num text-[#89C2E8]">
                当前阵线护阵加成：+{formationBonusPct}%
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {BORDERLAND_WAR_CAMPAIGNS.map((camp) => {
                const rec = nh.campaignRecords[camp.id];
                const chosenTactic = selectedTactics[camp.id] ?? camp.favoredTactic;
                return (
                  <div
                    key={camp.id}
                    className="p-3.5 bg-[#181D27] border border-[#E8E2D5]/12 rounded-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] px-1.5 py-0.5 bg-[#B84A39]/25 text-[#F0A496] rounded-xs mr-1.5">
                          {camp.typeLabel}
                        </span>
                        <span className="text-sm font-bold text-[#F5EFE3]">{camp.name}</span>
                      </div>
                      <span className="text-[11px] font-num text-[#E2C896]">
                        推荐战力 {formatCompactCn(camp.recommendedPower)}
                      </span>
                    </div>
                    <p className="text-xs text-[#BDB5A5]">{camp.description}</p>
                    <div className="text-[11px] text-[#9AD9BC]">{camp.objectiveSummary}</div>
                    <div className="text-[11px] text-[#8E8677]">
                      协同：{camp.alliedSquadName} · 敌情：{camp.enemySquadName}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {TACTIC_OPTIONS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            setSelectedTactics((prev) => ({ ...prev, [camp.id]: t.id }))
                          }
                          className={`px-2 py-1 text-[11px] rounded-xs border cursor-pointer ${
                            chosenTactic === t.id
                              ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                              : 'bg-[#12161E] text-[#A8A090] border-[#E8E2D5]/10'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-num text-[#A8A090]">
                        {rec
                          ? `战绩：胜 ${rec.clears} / 撤 ${rec.failures} · 最快 ${rec.bestRoundsUsed} 回合`
                          : `首通贡献 +${camp.rewards.contribution} · 物资 +${camp.rewards.garrisonSupply}`}
                      </span>
                      <button
                        type="button"
                        data-testid={`run-campaign-${camp.id}`}
                        disabled={!nh.imperialPassQualified}
                        onClick={() => onRunCampaign(camp.id, chosenTactic)}
                        className="px-3.5 py-1.5 text-xs font-bold bg-[#B84A39] hover:bg-[#CC5A48] text-[#F5EFE3] rounded-xs cursor-pointer disabled:opacity-45"
                      >
                        出征战役
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 6: Original Imperial City 6-Stage Hidden Line + Characters   */}
      {/* ================================================================ */}
      {subTab === 'oic_lore' && (
        <div className="space-y-4" data-testid="nh-panel-oic">
          {/* Original Imperial City 6-Stage Hidden Line */}
          <div className="p-4 bg-[#151921] border border-[#9E7AC4]/40 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-title text-base font-bold text-[#D8B4FE]">
                  {nh.originalImperialCityStage === 0
                    ? '荒漠深处的隐秘古史线索（尚未开启 · 0/6）'
                    : `原始帝城隐藏历史线（第 ${nh.originalImperialCityStage}/6 阶段 · 独立探索度 ${nh.originalImperialCityExplorationPct}%）`}
                </h2>
                <p className="text-xs text-[#A8A090] mt-0.5">
                  原始帝城拥有独立地图 ID 与独立探索进度，绝非帝关子地图；需依次完成六阶段考据与多阶阵纹解谜后方可踏足外围遗迹。
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="btn-advance-oic"
                  disabled={!entered}
                  onClick={onAdvanceOicStage}
                  className="px-3.5 py-1.5 text-xs font-bold bg-[#9E7AC4] hover:bg-[#B28FD6] text-[#111317] rounded-xs cursor-pointer disabled:opacity-45"
                >
                  {nh.originalImperialCityStage >= 6
                    ? '第一阶段探索已圆满'
                    : `核验并推进第 ${nh.originalImperialCityStage + 1} 阶段`}
                </button>
                {oicDiscovered && (
                  <button
                    type="button"
                    data-testid="btn-travel-oic"
                    onClick={() => onTravelMap(VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID)}
                    className="px-3 py-1.5 text-xs bg-[#211A2B] border border-[#9E7AC4]/55 text-[#D8B4FE] rounded-xs cursor-pointer"
                  >
                    前往【{VOLUME5_MAPS[VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID]?.name}】
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ORIGINAL_IMPERIAL_CITY_STAGES.map((st) => {
                const done = nh.originalImperialCityStage >= st.stage;
                const isNext = nh.originalImperialCityStage + 1 === st.stage;
                const masked = st.stage > nh.originalImperialCityStage + 1;
                return (
                  <div
                    key={st.id}
                    className={`p-3 rounded-xs border text-xs space-y-1 ${
                      done
                        ? 'bg-[#1D1826] border-[#9E7AC4]/50 text-[#F5EFE3]'
                        : isNext
                          ? 'bg-[#171A22] border-[#C9A96E]/35 text-[#D6CEBE]'
                          : 'bg-[#11141A] border-[#E8E2D5]/8 text-[#6E6960]'
                    }`}
                  >
                    <div className="font-bold">
                      {done ? '✓ ' : isNext ? '▸ ' : '🔒 '}
                      {masked ? `第 ${st.stage} 阶段 · ？？？` : st.title}
                    </div>
                    <div className="text-[11px] text-[#A8A090]">
                      来源：{masked ? '待前置线索明朗' : st.sourceLabel}
                    </div>
                    <p className="leading-relaxed">
                      {done
                        ? st.narrativeText
                        : isNext
                          ? st.summary
                          : '尚未触及此段隐秘古史。'}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Characters & Strict Exotic King Power Boundary */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {/* Meng Tianzheng */}
            <div className="p-4 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-serif-title text-sm font-bold text-[#E2C896] flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" />
                  孟天正 · 书院与帝关引路
                </h3>
                <span className="font-num text-xs text-[#67B996]">
                  {nh.mengTianzhengGuidanceStage}/3
                </span>
              </div>
              <p className="text-xs text-[#BDB5A5] leading-relaxed">
                参与古史研究、帝关任务与「以身为种」修行启迪。严格遵守时间线，绝不提前揭露最终剧情与最高形态。
              </p>
              <button
                type="button"
                data-testid="btn-interact-meng"
                disabled={!entered}
                onClick={onInteractMeng}
                className="w-full py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] rounded-xs cursor-pointer disabled:opacity-45"
              >
                聆听孟天正指引（{nh.mengTianzhengGuidanceStage}/3）
              </button>
            </div>

            {/* Shi Hao */}
            <div className="p-4 bg-[#151921] border border-[#4C9A7A]/30 rounded-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-serif-title text-sm font-bold text-[#7EC8A7] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  石昊 · 同代同行与切磋
                </h3>
                <span className="font-num text-xs text-[#E2C896]">
                  {nh.shiHaoInteractionStage}/3
                </span>
              </div>
              <p className="text-xs text-[#BDB5A5] leading-relaxed">
                依既有时间线在边荒与帝关相遇、合作勘察或友好切磋，尊重并保留其原著核心主线，玩家绝不取代石昊剧情。
              </p>
              <button
                type="button"
                data-testid="btn-interact-shihao"
                disabled={!entered}
                onClick={onInteractShiHao}
                className="w-full py-2 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DB18F] text-[#0E1311] rounded-xs cursor-pointer disabled:opacity-45"
              >
                与石昊交流合作（{nh.shiHaoInteractionStage}/3）
              </button>
            </div>

            {/* Anlan & Yutuo — Strictly Unchallengeable Aura Pressure */}
            <div className="p-4 bg-[#191214] border border-[#B84A39]/45 rounded-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-serif-title text-sm font-bold text-[#F0A496] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  安澜 · 俞陀（禁绝提前挑战）
                </h3>
                <span className="text-[10px] px-1.5 py-0.5 bg-[#B84A39]/25 text-[#F0A496] rounded-xs">
                  不可挑战
                </span>
              </div>
              <p className="text-xs text-[#D6B8B2] leading-relaxed">
                本卷仅允许通过古代石碑、战场残留气息与不可探查的远距残影感受不朽之王压迫感。真正交锋留待第六卷《异域·不朽王族》。
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="btn-probe-anlan"
                  disabled={!entered}
                  onClick={() => onProbeExoticKing('anlan')}
                  className="py-2 text-xs font-semibold bg-[#2B171A] hover:bg-[#3A1E22] border border-[#B84A39]/55 text-[#F0A496] rounded-xs cursor-pointer disabled:opacity-45"
                >
                  远观安澜残影
                </button>
                <button
                  type="button"
                  data-testid="btn-probe-yutuo"
                  disabled={!entered}
                  onClick={() => onProbeExoticKing('yutuo')}
                  className="py-2 text-xs font-semibold bg-[#2B171A] hover:bg-[#3A1E22] border border-[#B84A39]/55 text-[#F0A496] rounded-xs cursor-pointer disabled:opacity-45"
                >
                  感知俞陀古迹气息
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
