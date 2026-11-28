import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Crown,
  GraduationCap,
  Handshake,
  Lock,
  MapPin,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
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
} from '../game/data/upperRealmSystemsData';
import {
  UPPER_REALM_MIST_PROVINCES,
  VOLUME4_PROVINCE_BLUEPRINTS,
  VOLUME4_XIANGU_BLUEPRINTS,
} from '../game/data/upperRealmWorldData';
import {
  checkAcademyAdmission,
  checkUpperRealmEntry,
  ensureUpperRealmState,
  evaluateActiveUpperSynergies,
  getFactionStandingTier,
  getUpperRealmMapSummary,
  STANDING_META,
} from '../game/systems/upperRealmSystem';
import { GameState } from '../game/types';

type UpperTab = 'provinces' | 'academy' | 'factions' | 'competition' | 'characters';

interface UpperRealmViewProps {
  state: GameState;
  onEnterUpperRealm: () => void;
  onTravelMap: (mapId: string) => void;
  onOpenExplorationMap: (mapId: string) => void;
  onEnrollAcademy: () => void;
  onSelectMentor: (mentorId: string) => void;
  onVisitAcademyZone: (zoneId: string) => void;
  onCompleteAcademyQuest: (questId: string) => void;
  onBuyAcademyShop: (shopId: string) => void;
  onChallengeAcademyRank: () => void;
  onCompleteCommission: (commissionId: string) => void;
  onMakeDiplomaticChoice: (choiceId: string, optionId: string) => void;
  onBuyFactionShop: (shopId: string) => void;
  onRunCompetition: (eventId: string, answerOptionId?: string) => void;
  onYuechanQingyiAction: (stance: 'respect_both' | 'visit_qingyi' | 'consult_yuechan') => void;
  onAdvanceSkyHornAnt: () => void;
  onRecordCaoClue: (clueId: string) => void;
}

const STYLE_LABELS: Record<string, string> = {
  sword: '剑修',
  blade: '刀修',
  body: '体修',
  agility: '身法流',
  five_elements: '五行灵修',
};

export const UpperRealmView: React.FC<UpperRealmViewProps> = ({
  state,
  onEnterUpperRealm,
  onTravelMap,
  onOpenExplorationMap,
  onEnrollAcademy,
  onSelectMentor,
  onVisitAcademyZone,
  onCompleteAcademyQuest,
  onBuyAcademyShop,
  onChallengeAcademyRank,
  onCompleteCommission,
  onMakeDiplomaticChoice,
  onBuyFactionShop,
  onRunCompetition,
  onYuechanQingyiAction,
  onAdvanceSkyHornAnt,
  onRecordCaoClue,
}) => {
  const [subTab, setSubTab] = useState<UpperTab>('provinces');
  const [selectedFactionId, setSelectedFactionId] = useState<string>(UPPER_FACTIONS[0].id);
  const [puzzleAnswers, setPuzzleAnswers] = useState<Record<string, string>>({
    comp_array_puzzle: 'arr_ok',
  });

  const ur = ensureUpperRealmState(state);
  const entryCheck = checkUpperRealmEntry(state);
  const academyCheck = checkAcademyAdmission(state);
  const mapSummary = getUpperRealmMapSummary(state);
  const synergyEval = evaluateActiveUpperSynergies(state);
  const flags = new Set(state.lore?.plotFlags ?? []);
  const entered = Boolean(ur.enteredAt);

  const curRank = ACADEMY_RANKS[ur.academy.rankIndex] ?? ACADEMY_RANKS[0];
  const nextRank = ACADEMY_RANKS[ur.academy.rankIndex + 1];
  const selectedFaction = UPPER_FACTIONS.find((f) => f.id === selectedFactionId) ?? UPPER_FACTIONS[0];
  const selectedFactionProg = ur.factions[selectedFaction.id];
  const selectedStanding = getFactionStandingTier(selectedFactionProg?.reputation ?? 0);

  return (
    <div className="space-y-4 pb-8" data-testid="upper-realm-view">
      {/* Header Banner */}
      <div className="rounded-lg border border-amber-700/40 bg-gradient-to-br from-[#171b23] via-[#131720] to-[#1b1620] p-4 shadow-lg">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-amber-300">
              <Crown className="h-5 w-5" />
              <span className="text-xs tracking-[0.2em] uppercase text-amber-400/90">
                第四卷 · 三千道州 · 上界风云
              </span>
            </div>
            <h2 className="mt-1 text-xl font-bold text-stone-100">
              上界三千道州 · 天神书院与仙古遗地
            </h2>
            <p className="mt-1 text-xs text-stone-400">
              跨越下界八域太玄天门，踏入道统林立的三千道州。建立立足之地、入天神书院、深探四层仙古遗地（严守九天十地与仙王终战叙事边界）。
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 shrink-0">
            <div className="rounded border border-stone-800 bg-[#0f131a]/80 px-3 py-2 text-center min-w-[92px]">
              <div className="text-[11px] text-stone-400 whitespace-nowrap">道州通关</div>
              <div className="mt-0.5 text-sm font-bold text-amber-300 whitespace-nowrap">
                {mapSummary.clearedFormalMaps}/{mapSummary.totalFormalMaps}
              </div>
            </div>
            <div className="rounded border border-stone-800 bg-[#0f131a]/80 px-3 py-2 text-center min-w-[92px]">
              <div className="text-[11px] text-stone-400 whitespace-nowrap">书院位阶</div>
              <div className="mt-0.5 text-sm font-bold text-emerald-300 whitespace-nowrap">
                {ur.academy.admitted ? curRank.name : '未入学'}
              </div>
            </div>
            <div className="rounded border border-stone-800 bg-[#0f131a]/80 px-3 py-2 text-center min-w-[92px]">
              <div className="text-[11px] text-stone-400 whitespace-nowrap">天骄积分</div>
              <div className="mt-0.5 text-sm font-bold text-sky-300 whitespace-nowrap">
                {ur.competitionPoints}
              </div>
            </div>
            <div className="rounded border border-stone-800 bg-[#0f131a]/80 px-3 py-2 text-center min-w-[104px]">
              <div className="text-[11px] text-stone-400 whitespace-nowrap">流派协同</div>
              <div className="mt-0.5 text-sm font-bold text-purple-300 whitespace-nowrap">
                {synergyEval.activeSynergies.length > 0
                  ? synergyEval.activeSynergies[0].comboLabel
                  : '待激活'}
              </div>
            </div>
          </div>
        </div>

        {ur.lastActionNote && (
          <div className="mt-3 rounded border border-emerald-800/50 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-200">
            {ur.lastActionNote}
          </div>
        )}
      </div>

      {/* Entry Gate Panel when not yet entered */}
      {!entered && (
        <div className="rounded-lg border border-amber-700/50 bg-[#151821] p-4 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-bold text-amber-200">
                开启上界跨界古通道（前置条件校验）
              </h3>
              <p className="text-xs text-stone-400">
                需完成下界八域核心探索、持有北海鲲鹏传承印记并通过虚神界主要试炼，方能安然渡过空间通道进入上界接引古殿。
              </p>
            </div>
            <button
              type="button"
              data-testid="upper-enter-btn"
              disabled={!entryCheck.eligible}
              onClick={onEnterUpperRealm}
              className={`rounded px-4 py-2 text-sm font-semibold transition ${
                entryCheck.eligible
                  ? 'bg-amber-600 text-stone-950 hover:bg-amber-500'
                  : 'cursor-not-allowed bg-stone-800 text-stone-500'
              }`}
            >
              {entryCheck.eligible ? '踏入三千道州 · 上界接引古殿' : '前置条件未满'}
            </button>
          </div>
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
            {entryCheck.checks.map((chk) => (
              <div
                key={chk.label}
                className={`flex items-start gap-2 rounded border p-2.5 text-xs ${
                  chk.met
                    ? 'border-emerald-800/50 bg-emerald-950/20 text-emerald-200'
                    : 'border-stone-800 bg-[#0f131a] text-stone-400'
                }`}
              >
                {chk.met ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
                )}
                <div>
                  <div className="font-semibold">{chk.label}</div>
                  <div className="text-[11px] opacity-80">{chk.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-800 pb-2">
        {[
          { id: 'provinces', label: '道州星图与协同', icon: Compass },
          { id: 'academy', label: '天神书院', icon: GraduationCap },
          { id: 'factions', label: '道统势力关系', icon: Handshake },
          { id: 'competition', label: '三千州天才竞争', icon: Trophy },
          { id: 'characters', label: '人物脉络与仙古伏笔', icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`upper-tab-${tab.id}`}
              onClick={() => setSubTab(tab.id as UpperTab)}
              className={`flex items-center gap-1.5 rounded px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'border border-amber-500/60 bg-amber-900/30 text-amber-200'
                  : 'border border-stone-800 bg-[#14171f] text-stone-400 hover:border-stone-700 hover:text-stone-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Provinces, Xiangu Ruins, Mist Provinces & High-Tier Combat Synergies */}
      {subTab === 'provinces' && (
        <div className="space-y-5">
          {/* High-Tier Combat Synergies */}
          <div className="rounded-lg border border-stone-800 bg-[#14171f] p-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-amber-200">
                  <Swords className="h-4 w-4 text-amber-400" />
                  五大战斗流派 × 十凶鲲鹏 × 九阶神通体系 高阶协同体系
                </h3>
                <p className="text-xs text-stone-400">
                  当前激活流派：【{STYLE_LABELS[state.combatBuild?.activeStyleId ?? 'sword']}】·
                  五大流派均可独立通关第四卷全部道州与仙古核心守护者，不强制绑定单一流派。
                </p>
              </div>
              <span className="text-xs text-emerald-300">
                当前鲲鹏传承：第 {state.tenFiends?.entries?.kunpeng?.stage ?? 0} 阶（第5阶封存至后期纪元）
              </span>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {UPPER_STYLE_SYNERGIES.map((syn) => {
                const isActive = synergyEval.activeSynergies.some((a) => a.id === syn.id);
                return (
                  <div
                    key={syn.id}
                    className={`rounded border p-3 text-xs ${
                      isActive
                        ? 'border-emerald-600/60 bg-emerald-950/25'
                        : 'border-stone-800 bg-[#10131a]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-stone-100">{syn.name}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          isActive
                            ? 'bg-emerald-800/60 text-emerald-200'
                            : 'bg-stone-800 text-stone-400'
                        }`}
                      >
                        {isActive ? '已激活生效' : STYLE_LABELS[syn.styleId]}
                      </span>
                    </div>
                    <div className="mt-1 text-amber-300/90">{syn.comboLabel}</div>
                    <p className="mt-1 text-stone-400 leading-relaxed">{syn.description}</p>
                    <div className="mt-2 border-t border-stone-800/80 pt-1.5 text-[11px] text-sky-300/90">
                      {syn.bossCounterNote}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 9 Formal Upper Provinces + Ascension Gate + Academy Outer */}
          <div className="space-y-2.5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-stone-100">
              <MapPin className="h-4 w-4 text-amber-400" />
              三千道州正式开放地图（9 张：接引古殿 + 7 大道州 + 天神书院外山）
            </h3>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {VOLUME4_PROVINCE_BLUEPRINTS.map((bp) => {
                const unlocked = state.unlockedMaps.includes(bp.id);
                const cleared = flags.has(bp.clearFlag);
                return (
                  <div
                    key={bp.id}
                    className={`rounded-lg border p-3.5 ${
                      cleared
                        ? 'border-emerald-700/50 bg-[#121917]'
                        : unlocked
                          ? 'border-amber-700/40 bg-[#151821]'
                          : 'border-stone-800/80 bg-[#101218] opacity-80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-stone-100">{bp.mapName}</span>
                          {bp.isOriginalProvince && (
                            <span className="rounded border border-sky-700/50 bg-sky-950/40 px-1.5 py-0.5 text-[10px] text-sky-300">
                              游戏原创扩展
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-amber-300/80">{bp.theme}</div>
                      </div>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          cleared
                            ? 'bg-emerald-900/60 text-emerald-300'
                            : unlocked
                              ? 'bg-amber-900/50 text-amber-200'
                              : 'bg-stone-800 text-stone-500'
                        }`}
                      >
                        {cleared ? '主线已通关' : unlocked ? '已开放' : '待解锁'}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-stone-400 leading-relaxed">{bp.description}</p>
                    <div className="mt-2 space-y-1 rounded bg-[#0c0f15] p-2 text-[11px] text-stone-300">
                      <div>特产资源：{bp.resource.name} → 炼制【{bp.resource.craftOutputName}】</div>
                      <div>区域首领：{bp.bossMob.name}</div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onTravelMap(bp.id)}
                        className={`flex-1 rounded py-1.5 text-xs font-semibold transition ${
                          unlocked
                            ? 'bg-amber-600/90 text-stone-950 hover:bg-amber-500'
                            : 'cursor-not-allowed bg-stone-800 text-stone-500'
                        }`}
                      >
                        前往地图
                      </button>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onOpenExplorationMap(bp.id)}
                        className={`flex-1 rounded border py-1.5 text-xs font-semibold transition ${
                          unlocked
                            ? 'border-amber-600/60 bg-amber-950/30 text-amber-200 hover:bg-amber-900/40'
                            : 'cursor-not-allowed border-stone-800 text-stone-600'
                        }`}
                      >
                        古迹探索
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4-Layer Xiangu Ruins */}
          <div className="space-y-2.5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-purple-200">
              <Sparkles className="h-4 w-4 text-purple-400" />
              仙古遗地 · 四层深度探索结构（{mapSummary.xianguClearedLayers}/4 层已通关）
            </h3>
            <div className="grid gap-3 md:grid-cols-2">
              {VOLUME4_XIANGU_BLUEPRINTS.map((bp) => {
                const unlocked = state.unlockedMaps.includes(bp.id);
                const cleared = flags.has(bp.clearFlag);
                return (
                  <div
                    key={bp.id}
                    className={`rounded-lg border p-3.5 ${
                      cleared
                        ? 'border-emerald-700/50 bg-[#131a18]'
                        : unlocked
                          ? 'border-purple-700/50 bg-[#171422]'
                          : 'border-stone-800 bg-[#101218] opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-bold text-purple-100">{bp.mapName}</div>
                      <span className="text-[11px] font-semibold text-purple-300">
                        {cleared ? '已通关' : unlocked ? `第 ${bp.order} 层开放` : '逐层解锁'}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-amber-300/90">{bp.theme}</div>
                    <p className="mt-1.5 text-xs text-stone-400">{bp.description}</p>
                    <div className="mt-2 text-[11px] text-stone-300">
                      核心特产：{bp.resource.name} · 镇守首领：{bp.bossMob.name}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onTravelMap(bp.id)}
                        className={`flex-1 rounded py-1.5 text-xs font-semibold ${
                          unlocked
                            ? 'bg-purple-600 text-white hover:bg-purple-500'
                            : 'cursor-not-allowed bg-stone-800 text-stone-500'
                        }`}
                      >
                        进入此层
                      </button>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onOpenExplorationMap(bp.id)}
                        className={`flex-1 rounded border py-1.5 text-xs font-semibold ${
                          unlocked
                            ? 'border-purple-500/60 bg-purple-950/30 text-purple-200 hover:bg-purple-900/40'
                            : 'cursor-not-allowed border-stone-800 text-stone-600'
                        }`}
                      >
                        查看探索与谜题
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 8 Mist Provinces (Dynamic Extensible Framework) */}
          <div className="rounded-lg border border-stone-800 bg-[#12151d] p-4">
            <h3 className="text-sm font-bold text-stone-200">
              迷雾道州档案（8 大预留道州 · 动态数据扩展架构）
            </h3>
            <p className="mt-0.5 text-xs text-stone-400">
              三千道州浩瀚无边，以下道州目前以传闻与史录形式收录于星图之中，后续更新可直接以数据驱动形式接入完整探索链。
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {UPPER_REALM_MIST_PROVINCES.map((mp) => (
                <div
                  key={mp.id}
                  className="rounded border border-stone-800/90 bg-[#0d1017] p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-stone-200">{mp.name}</span>
                    <span className="text-[10px] text-stone-500">迷雾未探</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-amber-400/80">{mp.epithet}</div>
                  <p className="mt-1.5 text-[11px] text-stone-400">{mp.rumorSummary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Celestial Deity Academy (天神书院) */}
      {subTab === 'academy' && (
        <div className="space-y-4">
          {!ur.academy.admitted ? (
            <div className="rounded-lg border border-amber-700/50 bg-[#151821] p-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-bold text-amber-200">
                    天神书院 · 多条件综合入院考核
                  </h3>
                  <p className="text-xs text-stone-400">
                    书院收徒不唯单一战力，须综合考察上界主线、境界、天才试炼战绩、特殊人物评价与道州探索完成度。
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="upper-academy-enroll-btn"
                  disabled={!academyCheck.eligible}
                  onClick={onEnrollAcademy}
                  className={`rounded px-4 py-2 text-sm font-semibold transition ${
                    academyCheck.eligible
                      ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                      : 'cursor-not-allowed bg-stone-800 text-stone-500'
                  }`}
                >
                  {academyCheck.eligible ? '正式办理天神书院入院' : '入院条件未满'}
                </button>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {academyCheck.checks.map((chk) => (
                  <div
                    key={chk.label}
                    className={`flex items-start gap-2 rounded border p-2.5 text-xs ${
                      chk.met
                        ? 'border-emerald-700/50 bg-emerald-950/20 text-emerald-200'
                        : 'border-stone-800 bg-[#0e1118] text-stone-400'
                    }`}
                  >
                    {chk.met ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
                    )}
                    <div>
                      <div className="font-semibold">{chk.label}</div>
                      <div className="text-[11px] opacity-80">{chk.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Academy Status & Ranking */}
              <div className="rounded-lg border border-emerald-700/40 bg-[#131a18] p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <div className="text-xs text-emerald-400">天神书院正式学子</div>
                  <div className="mt-0.5 text-lg font-bold text-stone-100">
                    位阶：{curRank.name} · 贡献 {ur.academy.contribution} · 综合评估{' '}
                    {ur.academy.evaluationScore}
                  </div>
                  <div className="mt-1 text-xs text-stone-400">
                    当前特权：{curRank.perkSummary}
                    {nextRank
                      ? ` ｜ 晋升【${nextRank.name}】需贡献 ${nextRank.minContribution}、评估 ${nextRank.minEvaluation}`
                      : ' ｜ 已达本卷最高书院位阶！'}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="rounded border border-stone-800 bg-[#0e1318] px-3 py-2 text-center">
                    <div className="text-[11px] text-stone-400">试炼场排名</div>
                    <div className="text-base font-bold text-amber-300">
                      第 {ur.academy.trialRank} 名
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="upper-academy-rank-btn"
                    onClick={onChallengeAcademyRank}
                    className="rounded bg-amber-600 px-3.5 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-500"
                  >
                    挑战星辰试炼榜
                  </button>
                </div>
              </div>

              {/* 5 Switchable Mentors */}
              <div className="rounded-lg border border-stone-800 bg-[#14171f] p-4">
                <h3 className="text-sm font-bold text-amber-200">
                  书院讲武导师（5 大流派 · 随时自由切换，绝不锁死流派）
                </h3>
                <div className="mt-3 grid gap-2.5 md:grid-cols-2 xl:grid-cols-5">
                  {ACADEMY_MENTORS.map((m) => {
                    const selected = ur.academy.selectedMentorId === m.id;
                    return (
                      <div
                        key={m.id}
                        className={`rounded border p-3 text-xs flex flex-col justify-between ${
                          selected
                            ? 'border-amber-500/70 bg-amber-950/25'
                            : 'border-stone-800 bg-[#10131a]'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-stone-100">{m.name}</div>
                          <div className="text-[11px] text-amber-300">{m.title}</div>
                          <p className="mt-1.5 text-[11px] text-stone-400">{m.philosophy}</p>
                          <div className="mt-2 text-[11px] text-emerald-300">{m.bonusSummary}</div>
                        </div>
                        <button
                          type="button"
                          data-testid={`mentor-select-${m.id}`}
                          onClick={() => onSelectMentor(m.id)}
                          className={`mt-3 w-full rounded py-1.5 text-xs font-semibold transition ${
                            selected
                              ? 'bg-emerald-700/80 text-white'
                              : 'bg-stone-800 text-stone-200 hover:bg-amber-600 hover:text-stone-950'
                          }`}
                        >
                          {selected ? '当前指导导师' : '拜师研习'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 10 Academy Zones */}
              <div className="rounded-lg border border-stone-800 bg-[#14171f] p-4">
                <h3 className="text-sm font-bold text-stone-100">
                  天神书院十大区域（已踏访 {ur.academy.visitedZones.length}/{ACADEMY_ZONES.length}）
                </h3>
                <div className="mt-3 grid gap-2.5 md:grid-cols-2 xl:grid-cols-5">
                  {ACADEMY_ZONES.map((z) => {
                    const unlocked = ur.academy.rankIndex >= z.reqRankIndex;
                    const visited = ur.academy.visitedZones.includes(z.id);
                    return (
                      <div
                        key={z.id}
                        className={`rounded border p-3 text-xs flex flex-col justify-between ${
                          visited
                            ? 'border-emerald-800/60 bg-emerald-950/15'
                            : unlocked
                              ? 'border-stone-700 bg-[#10131a]'
                              : 'border-stone-800/70 bg-[#0d1016] opacity-70'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-stone-100">{z.name}</span>
                          </div>
                          <div className="text-[10px] text-amber-400/90">
                            需位阶：{ACADEMY_RANKS[z.reqRankIndex]?.name}
                          </div>
                          <p className="mt-1 text-[11px] text-stone-400">{z.description}</p>
                        </div>
                        <button
                          type="button"
                          data-testid={`academy-zone-${z.id}`}
                          disabled={!unlocked}
                          onClick={() => onVisitAcademyZone(z.id)}
                          className={`mt-2.5 w-full rounded py-1.5 text-[11px] font-semibold ${
                            unlocked
                              ? 'bg-sky-700/80 text-white hover:bg-sky-600'
                              : 'cursor-not-allowed bg-stone-800 text-stone-500'
                          }`}
                        >
                          {visited ? '继续研习' : unlocked ? '首次踏访研学' : '位阶不足'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Quests & Scriptorium Shop */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-lg border border-stone-800 bg-[#14171f] p-4 space-y-2.5">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-amber-200">
                    <BookOpen className="h-4 w-4" />
                    任务大殿（书院日常 / 考核 / 仙古考据 / 隐藏任务）
                  </h3>
                  {ACADEMY_QUESTS.map((q) => {
                    const done = ur.academy.completedQuests.includes(q.id);
                    return (
                      <div
                        key={q.id}
                        className="flex flex-col gap-2 rounded border border-stone-800 bg-[#10131a] p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="flex items-center gap-1.5 font-semibold text-stone-100">
                            <span>{q.title}</span>
                            {q.category === 'hidden' && (
                              <span className="rounded bg-purple-900/60 px-1.5 py-0.5 text-[10px] text-purple-200">
                                隐藏
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-stone-400">{q.description}</p>
                          <div className="mt-1 text-[11px] text-emerald-300">
                            奖励：贡献 +{q.rewardContribution} · 评估 +{q.rewardEvaluation}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={done && !q.repeatable}
                          onClick={() => onCompleteAcademyQuest(q.id)}
                          className={`shrink-0 rounded px-3 py-1.5 text-xs font-semibold ${
                            done && !q.repeatable
                              ? 'bg-emerald-950/50 text-emerald-400'
                              : 'bg-amber-600 text-stone-950 hover:bg-amber-500'
                          }`}
                        >
                          {done && !q.repeatable ? '已完成' : q.repeatable ? '交付日课' : '提交完成'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-lg border border-stone-800 bg-[#14171f] p-4 space-y-2.5">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-sky-200">
                    <Sparkles className="h-4 w-4" />
                    藏经阁兑换（当前贡献：{ur.academy.contribution}）
                  </h3>
                  {ACADEMY_SHOP_ITEMS.map((item) => {
                    const bought = ur.academy.purchasedShopCounts[item.id] ?? 0;
                    const maxed = Boolean(item.maxPurchases && bought >= item.maxPurchases);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col gap-2 rounded border border-stone-800 bg-[#10131a] p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="font-semibold text-stone-100">{item.name}</div>
                          <p className="mt-0.5 text-[11px] text-stone-400">{item.description}</p>
                          <div className="mt-1 text-[11px] text-amber-300">
                            需位阶：{ACADEMY_RANKS[item.reqRankIndex]?.name} · 消耗贡献 {item.costContribution}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={maxed || ur.academy.contribution < item.costContribution}
                          onClick={() => onBuyAcademyShop(item.id)}
                          className={`shrink-0 rounded px-3 py-1.5 text-xs font-semibold ${
                            maxed
                              ? 'bg-stone-800 text-stone-500'
                              : ur.academy.contribution >= item.costContribution
                                ? 'bg-sky-600 text-white hover:bg-sky-500'
                                : 'cursor-not-allowed bg-stone-800 text-stone-500'
                          }`}
                        >
                          {maxed ? '已兑完' : '兑换'}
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

      {/* TAB 3: Factions & Diplomacy */}
      {subTab === 'factions' && (
        <div className="space-y-4">
          {/* 8 Factions Selector Grid */}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {UPPER_FACTIONS.map((fac) => {
              const prog = ur.factions[fac.id];
              const tier = getFactionStandingTier(prog?.reputation ?? 0);
              const meta = STANDING_META[tier];
              const active = fac.id === selectedFaction.id;
              return (
                <button
                  key={fac.id}
                  type="button"
                  data-testid={`faction-card-${fac.id}`}
                  onClick={() => setSelectedFactionId(fac.id)}
                  className={`rounded-lg border p-3 text-left text-xs transition ${
                    active
                      ? 'border-amber-500/70 bg-amber-950/20'
                      : 'border-stone-800 bg-[#14171f] hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-stone-100">{fac.name}</span>
                    <span className={`text-[11px] font-semibold ${meta.colorClass}`}>
                      {meta.label}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-amber-300/80">
                    {fac.typeLabel} · {fac.tierLabel}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-stone-400">
                    <span>声望 {prog?.reputation ?? 0}</span>
                    <span>贡献 {prog?.contribution ?? 0}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Faction Detail: Commissions + Shop */}
          <div className="rounded-lg border border-stone-800 bg-[#14171f] p-4 space-y-4">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between border-b border-stone-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-stone-100">
                  {selectedFaction.name}{' '}
                  <span className={`ml-2 text-xs ${STANDING_META[selectedStanding].colorClass}`}>
                    【{STANDING_META[selectedStanding].label} · 声望 {selectedFactionProg?.reputation ?? 0}】
                  </span>
                </h3>
                <p className="mt-1 text-xs text-stone-400">{selectedFaction.description}</p>
                <div className="mt-1 text-[11px] text-emerald-300/90">
                  防锁死保障：{selectedFaction.alternativeRouteNote}
                </div>
              </div>
              <div className="text-xs text-stone-300 shrink-0">
                <div>核心人物：{selectedFaction.coreCharacters.join('、')}</div>
                <div>特色资源：{selectedFaction.specialtyResources.join('、')}</div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2">
                <div className="text-xs font-bold text-amber-300">势力委托（提升声望与贡献）</div>
                {UPPER_FACTION_COMMISSIONS.filter((c) => c.factionId === selectedFaction.id).map(
                  (comm) => (
                    <div
                      key={comm.id}
                      className="flex flex-col gap-2 rounded border border-stone-800 bg-[#10131a] p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="font-semibold text-stone-100">{comm.title}</div>
                        <div className="mt-0.5 text-[11px] text-stone-400">{comm.description}</div>
                        <div className="mt-1 text-[11px] text-emerald-300">
                          声望 +{comm.rewardReputation} · 贡献 +{comm.rewardContribution}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCompleteCommission(comm.id)}
                        className="shrink-0 rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-stone-950 hover:bg-amber-500"
                      >
                        交付委托
                      </button>
                    </div>
                  )
                )}
              </div>
              <div className="space-y-2">
                <div className="text-xs font-bold text-sky-300">
                  势力珍宝阁（当前贡献：{selectedFactionProg?.contribution ?? 0}）
                </div>
                {UPPER_FACTION_SHOP_ITEMS.filter((s) => s.factionId === selectedFaction.id).map(
                  (sh) => {
                    const bought = selectedFactionProg?.purchasedShopCounts?.[sh.id] ?? 0;
                    const maxed = Boolean(sh.maxPurchases && bought >= sh.maxPurchases);
                    return (
                      <div
                        key={sh.id}
                        className="flex flex-col gap-2 rounded border border-stone-800 bg-[#10131a] p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="font-semibold text-stone-100">{sh.name}</div>
                          <div className="mt-0.5 text-[11px] text-stone-400">{sh.description}</div>
                          <div className="mt-1 text-[11px] text-amber-300">
                            需声望【{STANDING_META[sh.reqStanding].label}】 · 消耗贡献 {sh.costContribution}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={maxed}
                          onClick={() => onBuyFactionShop(sh.id)}
                          className={`shrink-0 rounded px-3 py-1.5 text-xs font-semibold ${
                            maxed
                              ? 'bg-stone-800 text-stone-500'
                              : 'bg-sky-600 text-white hover:bg-sky-500'
                          }`}
                        >
                          {maxed ? '已兑换' : '兑换'}
                        </button>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          </div>

          {/* Diplomatic Choices & Relation Network */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-stone-800 bg-[#14171f] p-4 space-y-3">
              <h3 className="text-sm font-bold text-amber-200">
                道统博弈 · 外交抉择（仅影响声望与风味，绝不锁死主线）
              </h3>
              {UPPER_DIPLOMATIC_CHOICES.map((ch) => {
                const chosenId = ur.diplomaticChoicesMade[ch.id];
                return (
                  <div key={ch.id} className="rounded border border-stone-800 bg-[#10131a] p-3 space-y-2 text-xs">
                    <div className="font-bold text-stone-100">{ch.title}</div>
                    <p className="text-[11px] text-stone-400">{ch.summary}</p>
                    <div className="space-y-1.5">
                      {ch.options.map((opt) => {
                        const isPicked = chosenId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`diplomacy-${ch.id}-${opt.id}`}
                            disabled={Boolean(chosenId)}
                            onClick={() => onMakeDiplomaticChoice(ch.id, opt.id)}
                            className={`w-full rounded border p-2 text-left transition ${
                              isPicked
                                ? 'border-emerald-600 bg-emerald-950/30 text-emerald-200'
                                : chosenId
                                  ? 'border-stone-800 bg-[#0c0f15] text-stone-500'
                                  : 'border-stone-700 bg-[#151923] text-stone-200 hover:border-amber-500/60'
                            }`}
                          >
                            <div className="font-semibold">
                              {isPicked ? '✓ 已选：' : ''}
                              {opt.label}
                            </div>
                            <div className="text-[11px] opacity-80">{opt.detail}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-lg border border-stone-800 bg-[#14171f] p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-stone-100">三千道州势力关系图谱</h3>
              {UPPER_FACTION_RELATIONS.map((edge) => {
                const fromName = UPPER_FACTIONS.find((f) => f.id === edge.fromId)?.name ?? edge.fromId;
                const toName = UPPER_FACTIONS.find((f) => f.id === edge.toId)?.name ?? edge.toId;
                return (
                  <div
                    key={`${edge.fromId}_${edge.toId}`}
                    className="rounded border border-stone-800 bg-[#10131a] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-stone-200">
                        {fromName} ↔ {toName}
                      </span>
                      <span className="rounded bg-stone-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                        {edge.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-stone-400">{edge.loreNote}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Three Thousand Dao Provinces Genius Competition (7 Types) */}
      {subTab === 'competition' && (
        <div className="space-y-3">
          <div className="rounded-lg border border-stone-800 bg-[#14171f] p-3.5 text-xs text-stone-300">
            <strong className="text-amber-300">三千道州天才竞争（7 大赛事类型）：</strong>
            与各大道统、长生世家、太古神山模拟年轻天骄切磋较量，赢取称号、道州声望、稀缺炼材、功法线索与神通领悟加速（绝不直接白送顶级神通）。
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {GENIUS_COMPETITION_EVENTS.map((ev) => {
              const rec = ur.competitionRecords[ev.id];
              return (
                <div
                  key={ev.id}
                  className="rounded-lg border border-stone-800 bg-[#14171f] p-4 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-amber-900/50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                          {ev.typeLabel}
                        </span>
                        <span className="text-sm font-bold text-stone-100">{ev.name}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-stone-400">
                        赛区：{ev.provinceName} · 模拟对手：{ev.rivalName}（{ev.rivalLineage}）
                      </div>
                    </div>
                    {rec && (
                      <span className="rounded bg-emerald-950/60 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                        最佳第 {rec.bestRank} 名 · {rec.bestScore}分
                      </span>
                    )}
                  </div>
                  <p className="text-stone-400">{ev.description}</p>
                  <div className="rounded bg-[#0d1017] p-2 text-[11px] text-sky-300/90">
                    赛制：{ev.mechanicSummary} ｜ 契合流派：
                    {ev.favoredStyles.map((s) => STYLE_LABELS[s]).join(' / ')}
                  </div>

                  {ev.puzzlePrompt && (
                    <div className="space-y-1.5 rounded border border-purple-800/40 bg-purple-950/15 p-2.5">
                      <div className="font-semibold text-purple-200">{ev.puzzlePrompt.question}</div>
                      {ev.puzzlePrompt.options.map((opt) => (
                        <label
                          key={opt.id}
                          className="flex cursor-pointer items-center gap-2 text-[11px] text-stone-300"
                        >
                          <input
                            type="radio"
                            name={`puzzle_${ev.id}`}
                            checked={puzzleAnswers[ev.id] === opt.id}
                            onChange={() =>
                              setPuzzleAnswers((prev) => ({ ...prev, [ev.id]: opt.id }))
                            }
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <div className="text-[11px] text-amber-300/90">
                      首通奖励：积分 +{ev.rewards.scorePoints} · 声望 +{ev.rewards.factionReputation}
                      {ev.rewards.title ? ` · 称号「${ev.rewards.title}」` : ''}
                    </div>
                    <button
                      type="button"
                      data-testid={`comp-run-${ev.id}`}
                      disabled={!entered}
                      onClick={() => onRunCompetition(ev.id, puzzleAnswers[ev.id])}
                      className={`rounded px-3.5 py-1.5 text-xs font-semibold ${
                        entered
                          ? 'bg-amber-600 text-stone-950 hover:bg-amber-500'
                          : 'cursor-not-allowed bg-stone-800 text-stone-500'
                      }`}
                    >
                      {rec ? '再次挑战' : '参赛对决'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: Character Arcs & Strict Narrative Boundaries */}
      {subTab === 'characters' && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {/* Shi Hao */}
            <div className="rounded-lg border border-amber-700/40 bg-[#14171f] p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-amber-200">石昊 · 独立上界传奇线</span>
                <span className="rounded bg-amber-950/60 px-2 py-0.5 text-[10px] text-amber-300">
                  独立成长 · 绝不替代
                </span>
              </div>
              <p className="text-stone-400 leading-relaxed">
                石昊以“荒”之名先一步踏入三千道州，在火州、罪州与仙古秘境独立闯荡、走自己的无敌之路。玩家以同代道友与见证者身份与其偶遇、共探秘境，各自走出独一无二的长生道果。
              </p>
            </div>

            {/* Yuechan & Qingyi */}
            <div className="rounded-lg border border-sky-700/40 bg-[#14171f] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-sky-200">月婵（主身）× 清漪（次身）</span>
                <span className="text-emerald-300 font-semibold">
                  双身共鸣度：{ur.yuechanQingyiResonance}%
                </span>
              </div>
              <p className="text-stone-400">
                补天教一脉同源而生的主次双身：月婵主身清冷执道、清漪次身灵动重情。你在火州与罪州的抉择将见证她们走向独立与平衡。
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="char-yuechan-respect-btn"
                  disabled={!entered}
                  onClick={() => onYuechanQingyiAction('respect_both')}
                  className="rounded bg-sky-700/80 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-600 disabled:bg-stone-800 disabled:text-stone-500"
                >
                  尊重主次身独立道心 (+35%)
                </button>
                <button
                  type="button"
                  disabled={!entered}
                  onClick={() => onYuechanQingyiAction('visit_qingyi')}
                  className="rounded border border-sky-700/60 px-2.5 py-1.5 text-[11px] text-sky-200 hover:bg-sky-950/40 disabled:opacity-50"
                >
                  火州拜访清漪
                </button>
                <button
                  type="button"
                  disabled={!entered}
                  onClick={() => onYuechanQingyiAction('consult_yuechan')}
                  className="rounded border border-sky-700/60 px-2.5 py-1.5 text-[11px] text-sky-200 hover:bg-sky-950/40 disabled:opacity-50"
                >
                  补天问禅月婵
                </button>
              </div>
            </div>

            {/* Little Sky-Horn Ant */}
            <div className="rounded-lg border border-yellow-700/40 bg-[#14171f] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-yellow-200">小天角蚁 · 太古十凶遗脉</span>
                <span className="text-yellow-300 font-semibold">
                  力道试炼：{ur.skyHornAntTrialStage}/3 阶
                </span>
              </div>
              <p className="text-stone-400">
                栖身太古万兽州金蚁古坛的金色幼蚁，背负仙古十凶陨落血仇。通过三重力之血脉切磋可领悟《太古神山·天角力之战体》并获称号「十凶力道同袍」。
              </p>
              <button
                type="button"
                data-testid="char-sky-ant-trial-btn"
                disabled={!entered || ur.skyHornAntTrialStage >= 3}
                onClick={onAdvanceSkyHornAnt}
                className="rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-stone-950 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-500"
              >
                {ur.skyHornAntTrialStage >= 3
                  ? '三重力道试炼已圆满通关'
                  : `挑战小天角蚁力道试炼（第 ${ur.skyHornAntTrialStage + 1}/3 阶）`}
              </button>
            </div>

            {/* Cao Yusheng Reincarnation Clues */}
            <div className="rounded-lg border border-purple-700/40 bg-[#14171f] p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-purple-200">曹雨生 · 跨纪元轮回伏笔深化</span>
                <span className="text-purple-300 font-semibold">
                  已归档：{ur.caoYushengReincarnationClues.length}/3
                </span>
              </div>
              <p className="text-stone-400">
                身负第三杀阵的胖少年在玄穹古祠、罪州青铜门与仙古战壕留下耐人寻味的轮回痕迹（为后世遮天纪元段德深埋伏笔，绝不提前剧透最终真相）。
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'cao_third_killing_array', label: '玄穹第三杀阵残图' },
                  { id: 'cao_sin_province_carving', label: '罪州“道爷到此一游”' },
                  { id: 'cao_xiangu_reincarnation_echo', label: '仙古战壕轮回回响' },
                ].map((cl) => {
                  const has = ur.caoYushengReincarnationClues.includes(cl.id);
                  return (
                    <button
                      key={cl.id}
                      type="button"
                      disabled={!entered || has}
                      onClick={() => onRecordCaoClue(cl.id)}
                      className={`rounded border px-2 py-1 text-[11px] ${
                        has
                          ? 'border-emerald-700 bg-emerald-950/30 text-emerald-300'
                          : 'border-purple-700/60 bg-purple-950/25 text-purple-200 hover:bg-purple-900/40'
                      }`}
                    >
                      {has ? `✓ ${cl.label}` : `归档：${cl.label}`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Anti-Spoiler Narrative Boundary Panel */}
          <div className="rounded-lg border border-rose-900/50 bg-[#181217] p-4 text-xs space-y-2">
            <div className="flex items-center gap-2 font-bold text-rose-200">
              <Shield className="h-4 w-4 text-rose-400" />
              第四卷叙事边界与防剧透封印清单
            </div>
            <div className="grid gap-2 md:grid-cols-3 text-[11px] text-stone-300">
              <div className="rounded border border-stone-800 bg-[#110e12] p-2.5">
                <div className="font-semibold text-amber-300">孟天正（天神书院大长老）</div>
                <p className="mt-1 text-stone-400">
                  本卷仅以书院传闻、历史典籍与“以身为种”石刻残韵呈现，严格封存其帝关真仙级终极实力。
                </p>
              </div>
              <div className="rounded border border-stone-800 bg-[#110e12] p-2.5">
                <div className="font-semibold text-rose-300">九天十地 · 异域 · 仙王核心战争</div>
                <p className="mt-1 text-stone-400">
                  仙古遗地第四层仅留历史伏笔与青铜天门封印，严禁提前开放九天十地、安澜/俞陀真身及仙王大战。
                </p>
              </div>
              <div className="rounded border border-stone-800 bg-[#110e12] p-2.5">
                <div className="font-semibold text-purple-300">遮天诸帝与鲲鹏第5阶</div>
                <p className="mt-1 text-stone-400">
                  叶凡、狠人大帝、无始大帝与鲲鹏完整传承（第5阶）仍保持跨纪元封印状态，静候后续高阶篇章！
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
