import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  Crown,
  Eye,
  Flame,
  Hammer,
  Lock,
  MapPin,
  Orbit,
  ScrollText,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Users,
} from 'lucide-react';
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
} from '../game/data/immortalDomainSystemsData';
import {
  VOLUME8_BURIAL_MAP_CHAIN,
  VOLUME8_IMMORTAL_MAP_CHAIN,
  VOLUME8_LONGEVITY_ROAD_MAP_ID,
  VOLUME8_MAPS,
} from '../game/data/immortalDomainWorldData';
import { ITEMS } from '../game/data/items';
import { formatCompactCn } from '../game/format';
import {
  checkImmortalDomainEntry,
  checkLongevityRoadUnlock,
  ensureImmortalDomainState,
  evaluateImmortalDomainBonuses,
  getVolume8CompletionChecklist,
  MAX_ACTIVE_BURIAL_IMPRINTS,
} from '../game/systems/immortalDomainSystem';
import { getItemCount } from '../game/systems/inventorySystem';
import {
  BurialImprintId,
  GameState,
  ImmortalFactionId,
  ImmortalLawId,
} from '../game/types';

type V8Tab =
  | 'starMap'
  | 'immortalExplore'
  | 'factions'
  | 'burialWorld'
  | 'samsara'
  | 'laws'
  | 'artifacts'
  | 'longevityRoad'
  | 'archives';

interface ImmortalDomainViewProps {
  state: GameState;
  onEnterImmortalDomain: () => void;
  onEnterBurialBranch: () => void;
  onAdvanceChapter: () => void;
  onStudyLaw: (lawId: ImmortalLawId) => void;
  onToggleBurialImprint: (imprintId: BurialImprintId) => void;
  onAdvanceArtifact: (artifactId: string) => void;
  onPerformCommission: (factionId: ImmortalFactionId) => void;
  onBuyShopItem: (shopItemId: string) => void;
  onRunTrial: (trialId: string) => void;
  onObserveProjection: (
    projectionId: 'v8_ruined_dao_king_echo' | 'v8_burial_king_remnant_echo'
  ) => void;
  onAdvanceArchive: (archiveId: string) => void;
  onUnlockLongevityRoad: () => void;
  onAdvanceLongevityRoad: () => void;
  onTravelMap: (mapId: string) => void;
  onOpenExplorationMap: (mapId: string) => void;
}

const BURIAL_RESOURCE_IDS = [
  'mat_v8_myriad_earth',
  'mat_v8_burial_crystal',
  'mat_v8_life_death_crystal',
  'mat_v8_samsara_fragment',
  'mat_v8_burial_bone_jade',
  'mat_v8_burial_essence',
  'mat_v8_memory_dust_crystal',
];

const IMMORTAL_RESOURCE_IDS = [
  'mat_v8_immortal_spirit_jade',
  'mat_v8_ancient_immortal_gold',
  'mat_v8_immortal_herb_dew',
  'mat_v8_law_crystal_shard',
  'mat_v8_artifact_fragment',
];

export const ImmortalDomainView: React.FC<ImmortalDomainViewProps> = ({
  state,
  onEnterImmortalDomain,
  onEnterBurialBranch,
  onAdvanceChapter,
  onStudyLaw,
  onToggleBurialImprint,
  onAdvanceArtifact,
  onPerformCommission,
  onBuyShopItem,
  onRunTrial,
  onObserveProjection,
  onAdvanceArchive,
  onUnlockLongevityRoad,
  onAdvanceLongevityRoad,
  onTravelMap,
  onOpenExplorationMap,
}) => {
  const [tab, setTab] = useState<V8Tab>('starMap');

  const idState = ensureImmortalDomainState(state);
  const entryCheck = checkImmortalDomainEntry(state);
  const entered = Boolean(idState.enteredAt);
  const burialEntered = Boolean(idState.burialEnteredAt);
  const currentChapterDef =
    IMMORTAL_CHAPTERS.find((c) => c.chapter === idState.currentChapter) ?? IMMORTAL_CHAPTERS[0];
  const bonuses = evaluateImmortalDomainBonuses(state);
  const roadCheck = checkLongevityRoadUnlock(state);
  const checklist = getVolume8CompletionChecklist(state);
  const totalLawLevels = Object.values(idState.lawLevels).reduce((s, lv) => s + lv, 0);

  const isBurialTheme = tab === 'burialWorld' || tab === 'samsara';

  const tabs: { id: V8Tab; label: string; tone: 'immortal' | 'burial' | 'dual'; icon: React.ReactNode }[] = [
    { id: 'starMap', label: '仙域星图', tone: 'immortal', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'immortalExplore', label: '仙域探索', tone: 'immortal', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'factions', label: '仙域势力', tone: 'immortal', icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'burialWorld', label: '葬土世界', tone: 'burial', icon: <Skull className="w-3.5 h-3.5" /> },
    { id: 'samsara', label: '生死轮回', tone: 'burial', icon: <Orbit className="w-3.5 h-3.5" /> },
    { id: 'laws', label: '仙道法则', tone: 'immortal', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'artifacts', label: '仙器修复', tone: 'dual', icon: <Hammer className="w-3.5 h-3.5" /> },
    { id: 'longevityRoad', label: '长生古路', tone: 'dual', icon: <MapPin className="w-3.5 h-3.5" /> },
    { id: 'archives', label: '古史档案', tone: 'dual', icon: <BookOpen className="w-3.5 h-3.5" /> },
  ];

  const immortalTrials = IMMORTAL_DOMAIN_TRIALS.filter((t) => t.branch === 'immortal_domain');
  const burialTrials = IMMORTAL_DOMAIN_TRIALS.filter((t) => t.branch === 'burial_ground');
  const roadTrials = IMMORTAL_DOMAIN_TRIALS.filter((t) => t.branch === 'longevity_road');

  return (
    <div
      data-testid="immortal-domain-view"
      className={`space-y-4 transition-colors ${
        isBurialTheme ? 'rounded-xs' : ''
      }`}
    >
      {/* Dual-Theme Top Banner */}
      <section
        className={`p-5 rounded-xs border transition-colors ${
          isBurialTheme
            ? 'bg-gradient-to-br from-[#0B0A0E] via-[#14110D] to-[#1A140C] border-amber-700/45'
            : 'bg-gradient-to-br from-[#0D1720] via-[#12202B] to-[#17232E] border-cyan-400/35'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div
              className={`text-[11px] tracking-[0.22em] uppercase ${
                isBurialTheme ? 'text-amber-400/90' : 'text-cyan-300'
              }`}
            >
              第八卷 · 独立 MOD 扩展《完美世界 × 遮天》 ·{' '}
              {isBurialTheme ? '葬土独立世界观（墨色暗金 · 生死轮回）' : '仙域长生纪元（青金仙辉 · 仙古道统）'}
            </div>
            <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">
              仙域·葬土与长生古路
            </h1>
            <p className="text-xs text-[#BDB5A5] max-w-3xl leading-relaxed">
              仙域（8 图 + 古老仙城 8 职 NPC）与葬土（8 图 + 葬族聚落 6 职 NPC）双线独立并行，交汇解锁隐藏区域【长生古路·前段】。
              真仙王、葬王、准仙帝、尸骸仙帝、完整界海与终极古地在本卷严守封印与不可挑战边界。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!entered ? (
              <button
                type="button"
                data-testid="enter-immortal-domain-btn"
                onClick={onEnterImmortalDomain}
                className="px-4 py-2.5 text-xs font-bold bg-cyan-600 hover:bg-cyan-500 text-[#09131A] rounded-xs cursor-pointer"
              >
                踏入第八卷·仙域接引古地
              </button>
            ) : (
              <>
                <div className="px-3 py-1.5 bg-[#0C141C]/80 border border-cyan-400/30 rounded-xs text-xs font-num">
                  <span className="text-cyan-300">仙令</span>{' '}
                  <strong className="text-[#F5EFE3]">{formatCompactCn(idState.immortalTokens)}</strong>
                </div>
                <div className="px-3 py-1.5 bg-[#120F0B]/90 border border-amber-700/40 rounded-xs text-xs font-num">
                  <span className="text-amber-300">葬令</span>{' '}
                  <strong className="text-[#F5EFE3]">{formatCompactCn(idState.burialTokens)}</strong>
                </div>
                <div className="px-3 py-1.5 bg-[#161B24] border border-[#C9A96E]/30 rounded-xs text-xs font-num">
                  <span className="text-[#E2C896]">章节</span>{' '}
                  <strong className="text-[#F5EFE3]">第 {idState.currentChapter}/5 章</strong>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Status Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-4 text-xs">
          <div className="p-2.5 bg-black/30 border border-cyan-400/20 rounded-xs">
            <div className="text-[11px] text-cyan-200/80">仙域仙气适应度</div>
            <div className="font-num font-bold text-cyan-100 mt-0.5">
              {idState.immortalQiAdaptation}%
            </div>
          </div>
          <div className="p-2.5 bg-black/30 border border-amber-700/35 rounded-xs">
            <div className="text-[11px] text-amber-300/85">葬土冥气适应度</div>
            <div className="font-num font-bold text-amber-200 mt-0.5">
              {burialEntered ? `${idState.burialAuraAdaptation}%` : '未开启葬土分支'}
            </div>
          </div>
          <div className="p-2.5 bg-black/30 border border-[#C9A96E]/25 rounded-xs">
            <div className="text-[11px] text-[#E2C896]/85">六大仙道法则总阶</div>
            <div className="font-num font-bold text-[#F5EFE3] mt-0.5">
              Lv.{totalLawLevels} / 30（纯被动）
            </div>
          </div>
          <div className="p-2.5 bg-black/30 border border-[#E8E2D5]/12 rounded-xs">
            <div className="text-[11px] text-[#BDB5A5]">长生古路·前段</div>
            <div className="font-num font-bold text-[#7EC8A7] mt-0.5">
              {idState.longevityRoadUnlocked
                ? `已开启 (${idState.longevityRoadStage}/5 段)`
                : '待仙葬双线交汇'}
            </div>
          </div>
        </div>

        {idState.lastActionNote && (
          <div className="mt-3 px-3 py-2 text-xs bg-black/35 border border-[#C9A96E]/25 text-[#E2C896] rounded-xs">
            最新动向：{idState.lastActionNote}
          </div>
        )}
      </section>

      {/* Prerequisite Gate Banner when not entered */}
      {!entered && (
        <section className="p-4 bg-[#151921] border border-cyan-400/30 rounded-xs space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-cyan-200">
            <Lock className="w-4 h-4" />
            第八卷《仙域·葬土与长生古路》进入前提校验
          </div>
          <p className="text-xs text-[#A8A090]">
            需先完成第七卷《异域·边荒烽火与不朽王影》并取得第八卷前置印记（flag_v8_sea_of_realms_prelude）方可踏入仙域接引古地。
          </p>
          <ul className="space-y-1 text-xs">
            {entryCheck.checks.map((c, i) => (
              <li key={i} className={c.met ? 'text-[#7EC8A7]' : 'text-[#E89B8E]'}>
                {c.met ? '✓' : '✗'} {c.label} — {c.detail}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 9-Tab Navigation Bar */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E8E2D5]/10 pb-3">
        {tabs.map((t) => {
          const active = tab === t.id;
          const activeClass =
            t.tone === 'burial'
              ? 'bg-amber-700 text-[#FAF3E0] border-amber-400 font-semibold'
              : t.tone === 'immortal'
                ? 'bg-cyan-600 text-[#07131B] border-cyan-300 font-semibold'
                : 'bg-[#C9A96E] text-[#111317] border-[#E2C896] font-semibold';
          const idleClass =
            t.tone === 'burial'
              ? 'bg-[#14110E] text-amber-300/90 border-amber-700/35 hover:border-amber-500/60'
              : t.tone === 'immortal'
                ? 'bg-[#101922] text-cyan-200/90 border-cyan-500/25 hover:border-cyan-400/60'
                : 'bg-[#151921] text-[#D6CEBE] border-[#C9A96E]/25 hover:border-[#C9A96E]/60';
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`v8-tab-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 text-xs rounded-xs border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                active ? activeClass : idleClass
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 仙域星图 (starMap) */}
      {tab === 'starMap' && (
        <div className="space-y-4">
          {/* Chapter Progress Card */}
          <section className="p-4 bg-[#101A23] border border-cyan-400/30 rounded-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-[11px] text-cyan-300 tracking-wider">
                  当前主线章节 · 第 {currentChapterDef.chapter} 章
                </div>
                <h2 className="font-serif-title text-lg font-bold text-[#F5EFE3]">
                  {currentChapterDef.title} — {currentChapterDef.subtitle}
                </h2>
              </div>
              <button
                type="button"
                data-testid="advance-v8-chapter-btn"
                disabled={!entered || idState.currentChapter >= 5}
                onClick={onAdvanceChapter}
                className="px-3.5 py-2 text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-45 text-[#08131A] rounded-xs cursor-pointer shrink-0"
              >
                {idState.currentChapter >= 5 ? '五章推进已抵达终章' : `推进至第 ${idState.currentChapter + 1} 章`}
              </button>
            </div>
            <p className="text-xs text-[#D6CEBE]">{currentChapterDef.summary}</p>
            <p className="text-xs text-cyan-200/80 italic">{currentChapterDef.narrativeText}</p>
            <div className="grid grid-cols-5 gap-1.5 pt-1">
              {IMMORTAL_CHAPTERS.map((ch) => {
                const done = idState.completedChapters.includes(ch.chapter);
                const curr = idState.currentChapter === ch.chapter;
                return (
                  <div
                    key={ch.chapter}
                    className={`p-2 rounded-xs border text-[11px] ${
                      done
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                        : curr
                          ? 'bg-cyan-950/50 border-cyan-400/60 text-cyan-100'
                          : 'bg-[#0C1219] border-[#E8E2D5]/10 text-[#787266]'
                    }`}
                  >
                    <div className="font-bold">第{ch.chapter}章</div>
                    <div className="truncate">{ch.title}</div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 8 Immortal Domain Maps */}
          <section className="p-4 bg-[#101A23] border border-cyan-400/25 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif-title text-base font-bold text-cyan-100">
                仙域八大区域星图（青金仙辉 · 古老仙城 8 职安全枢纽）
              </h3>
              <span className="text-xs font-num text-cyan-300/80">
                已解锁 {VOLUME8_IMMORTAL_MAP_CHAIN.filter((id) => state.unlockedMaps.includes(id)).length} / 8
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {VOLUME8_IMMORTAL_MAP_CHAIN.map((mapId) => {
                const m = VOLUME8_MAPS[mapId];
                if (!m) return null;
                const unlocked = state.unlockedMaps.includes(mapId);
                return (
                  <div
                    key={mapId}
                    className={`p-3.5 rounded-xs border space-y-2 ${
                      unlocked
                        ? 'bg-[#14222E] border-cyan-400/30'
                        : 'bg-[#0C1218] border-[#E8E2D5]/8 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-sm text-[#F5EFE3] flex items-center gap-1.5">
                        <span>{m.name}</span>
                        {m.type === 'safe' && (
                          <span className="px-1.5 py-0.5 text-[10px] rounded bg-emerald-900/70 text-emerald-200">
                            安全仙城·8职NPC
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-num text-cyan-300">
                        {unlocked ? '已解锁' : '未解锁'}
                      </span>
                    </div>
                    <p className="text-xs text-[#BDB5A5]">{m.description}</p>
                    <div className="text-[11px] text-cyan-200/75">
                      特产：{m.specialResources.join(' · ')}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onTravelMap(mapId)}
                        className="px-2.5 py-1 text-xs bg-cyan-600/90 hover:bg-cyan-500 disabled:opacity-40 text-[#07131B] font-semibold rounded-xs cursor-pointer"
                      >
                        前往舆图
                      </button>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onOpenExplorationMap(mapId)}
                        className="px-2.5 py-1 text-xs border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/15 disabled:opacity-40 rounded-xs cursor-pointer"
                      >
                        古迹探索与解谜
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Passive Bonus & Checklist Overview */}
          <section className="p-4 bg-[#141821] border border-[#C9A96E]/25 rounded-xs space-y-3">
            <h3 className="font-serif-title text-sm font-bold text-[#E2C896]">
              第八卷总加成与主线目标清单（{checklist.completedCount}/{checklist.totalCount}）
            </h3>
            <div className="flex flex-wrap gap-3 text-xs font-num text-[#D6CEBE]">
              <span>攻伐 {bonuses.atkPct >= 0 ? '+' : ''}{(bonuses.atkPct * 100).toFixed(1)}%</span>
              <span>防御 +{(bonuses.defPct * 100).toFixed(1)}%</span>
              <span>气血 +{(bonuses.hpPct * 100).toFixed(1)}%</span>
              <span>修炼效率 {bonuses.cultivationPct >= 0 ? '+' : ''}{(bonuses.cultivationPct * 100).toFixed(1)}%</span>
              <span>生死抗性 +{(bonuses.lifeDeathResistPct * 100).toFixed(1)}%</span>
              <span>元神稳固 +{(bonuses.soulStabilityPct * 100).toFixed(1)}%</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
              {checklist.items.map((item) => (
                <div
                  key={item.id}
                  className="px-2.5 py-1.5 bg-[#1A1F29] rounded-xs flex items-center gap-2"
                >
                  <CheckCircle2
                    className={`w-3.5 h-3.5 shrink-0 ${
                      item.done ? 'text-emerald-400' : 'text-[#5A554C]'
                    }`}
                  />
                  <span className={item.done ? 'text-emerald-200' : 'text-[#9A9386]'}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: 仙域探索 (immortalExplore) */}
      {tab === 'immortalExplore' && (
        <div className="space-y-4">
          <section className="p-4 bg-[#101A23] border border-cyan-400/30 rounded-xs space-y-3">
            <h2 className="font-serif-title text-base font-bold text-cyan-100">
              仙域核心资源储备（多渠道防卡关：采集 / 掉落 / 仙城商铺 / 势力委托）
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {IMMORTAL_RESOURCE_IDS.map((id) => (
                <div key={id} className="p-2.5 bg-[#152330] border border-cyan-400/20 rounded-xs text-xs">
                  <div className="text-cyan-200 font-semibold truncate">{ITEMS[id]?.name ?? id}</div>
                  <div className="font-num text-base font-bold text-[#F5EFE3] mt-1">
                    {getItemCount(state, id)}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="p-4 bg-[#101A23] border border-cyan-400/30 rounded-xs space-y-3">
            <h2 className="font-serif-title text-base font-bold text-cyan-100">
              仙域试炼与秘境演武（五大战斗流派全兼容 · 失利安全撤回古老仙城且零损毁）
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {immortalTrials.map((tr) => {
                const clears = idState.clearedTrials[tr.id] ?? 0;
                return (
                  <div
                    key={tr.id}
                    className="p-3.5 bg-[#152330] border border-cyan-400/25 rounded-xs flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-sm text-[#F5EFE3]">{tr.name}</span>
                        <span className="text-[11px] font-num text-cyan-300">通关 {clears} 次</span>
                      </div>
                      <p className="text-xs text-[#BDB5A5]">{tr.description}</p>
                      <div className="text-[11px] font-num text-cyan-200/80">
                        推荐战力：{formatCompactCn(tr.recommendedPower)} · 奖励：仙令 +{tr.rewards.immortalTokens ?? 0}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`v8-trial-${tr.id}`}
                      disabled={!entered}
                      onClick={() => onRunTrial(tr.id)}
                      className="w-full py-2 text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-[#07131B] rounded-xs cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      挑战仙域试炼
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: 仙域势力 (factions) */}
      {tab === 'factions' && (
        <div className="space-y-4">
          <section className="p-4 bg-[#101A23] border border-cyan-400/30 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-cyan-100">
                仙域与葬土三大势力声望委托（10 分钟防刷平滑递减机制）
              </h2>
              <span className="text-xs font-num text-cyan-300">
                本周期委托次数：{idState.commissionCycleCount}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {IMMORTAL_FACTIONS.map((fac) => {
                const rep = idState.factionReputation[fac.id] ?? 0;
                const locked = fac.realmSide === 'burial_ground' && !burialEntered;
                return (
                  <div
                    key={fac.id}
                    className={`p-3.5 rounded-xs border flex flex-col justify-between gap-3 ${
                      fac.realmSide === 'burial_ground'
                        ? 'bg-[#15110C] border-amber-700/40'
                        : 'bg-[#152330] border-cyan-400/25'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="text-[10px] text-[#C9A96E]">{fac.leaderTitle}</div>
                      <div className="font-bold text-sm text-[#F5EFE3]">{fac.name}</div>
                      <p className="text-xs text-[#BDB5A5]">{fac.summary}</p>
                      <div className="text-xs font-num text-[#E2C896]">
                        当前声望：{rep} · 奖励：{ITEMS[fac.commissionRewardItemId]?.name ?? fac.commissionRewardItemId}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`v8-commission-${fac.id}`}
                      disabled={!entered || locked}
                      onClick={() => onPerformCommission(fac.id)}
                      className={`w-full py-2 text-xs font-semibold rounded-xs cursor-pointer disabled:opacity-40 ${
                        fac.realmSide === 'burial_ground'
                          ? 'bg-amber-700 hover:bg-amber-600 text-[#FAF3E0]'
                          : 'bg-cyan-600 hover:bg-cyan-500 text-[#07131B]'
                      }`}
                    >
                      {locked ? '需先开启葬土世界分支' : `执行委托：${fac.commissionLabel}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="p-4 bg-[#141821] border border-[#C9A96E]/30 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                仙令 / 葬令双界兑换殿（严守边界：绝不出售顶级仙王兵器）
              </h2>
              <span className="text-xs font-num text-[#A8A090]">
                仙令 {idState.immortalTokens} · 葬令 {idState.burialTokens}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {IMMORTAL_DOMAIN_SHOP.map((sh) => {
                const bought = idState.purchasedShopCounts[sh.id] ?? 0;
                const soldOut = sh.maxPurchases !== undefined && bought >= sh.maxPurchases;
                const isBurial = sh.costCurrency === 'burialTokens';
                return (
                  <div
                    key={sh.id}
                    className={`p-3 rounded-xs border flex items-center justify-between gap-3 ${
                      isBurial
                        ? 'bg-[#15110C] border-amber-700/35'
                        : 'bg-[#121D27] border-cyan-400/25'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="font-bold text-xs text-[#F5EFE3]">{sh.name}</div>
                      <div className="text-[11px] text-[#A8A090]">{sh.description}</div>
                      <div className="text-[11px] font-num text-[#E2C896]">
                        消耗：{sh.costAmount} {isBurial ? '葬令' : '仙令'}
                        {sh.maxPurchases !== undefined && ` · 已购 ${bought}/${sh.maxPurchases}`}
                      </div>
                    </div>
                    <button
                      type="button"
                      data-testid={`v8-shop-${sh.id}`}
                      disabled={!entered || soldOut}
                      onClick={() => onBuyShopItem(sh.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xs shrink-0 cursor-pointer disabled:opacity-40 ${
                        isBurial
                          ? 'bg-amber-700 hover:bg-amber-600 text-[#FAF3E0]'
                          : 'bg-cyan-600 hover:bg-cyan-500 text-[#07131B]'
                      }`}
                    >
                      {soldOut ? '已兑罄' : '兑换'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: 葬土世界 (burialWorld — Dark Ink & Muted Gold Theme!) */}
      {tab === 'burialWorld' && (
        <div className="space-y-4">
          <section className="p-4 bg-[#110E0B] border border-amber-700/45 rounded-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-amber-400 tracking-widest uppercase">
                  INDEPENDENT WORLDVIEW · 葬土并非仙域附属地牢，而是独立古老生命体系
                </div>
                <h2 className="font-serif-title text-lg font-bold text-amber-100 mt-0.5">
                  葬土世界 · 墨色暗金八大秘境与葬族聚落（6 职 NPC）
                </h2>
              </div>
              {!burialEntered ? (
                <button
                  type="button"
                  data-testid="enter-burial-branch-btn"
                  disabled={!entered}
                  onClick={onEnterBurialBranch}
                  className="px-4 py-2 text-xs font-bold bg-amber-700 hover:bg-amber-600 disabled:opacity-40 text-[#FAF3E0] rounded-xs cursor-pointer shrink-0"
                >
                  循仙古线索开启葬土独立分支
                </button>
              ) : (
                <span className="px-3 py-1.5 text-xs font-semibold bg-amber-950/80 border border-amber-600/50 text-amber-200 rounded-xs">
                  葬土独立世界线已开启 · 适应度 {idState.burialAuraAdaptation}%
                </span>
              )}
            </div>

            {/* 7 Independent Burial Resources (Highlighting 万物土!) */}
            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold text-amber-300">
                葬土七大独立资源（万物土严禁退化为普通金属矿，专司仙器温养、古阵稳定与枯荣平衡）
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {BURIAL_RESOURCE_IDS.map((id) => {
                  const isMyriad = id === 'mat_v8_myriad_earth';
                  return (
                    <div
                      key={id}
                      className={`p-2.5 rounded-xs border text-xs ${
                        isMyriad
                          ? 'bg-amber-950/55 border-amber-400/65'
                          : 'bg-[#19140F] border-amber-800/40'
                      }`}
                    >
                      <div className="font-bold text-amber-100 truncate">
                        {ITEMS[id]?.name ?? id}
                      </div>
                      <div className="font-num text-base font-bold text-[#F5EFE3] mt-1">
                        {getItemCount(state, id)}
                      </div>
                      <div className="text-[10px] text-amber-300/75 truncate mt-0.5">
                        {isMyriad ? '核心奇壤·温养仙器' : '葬土独立奇材'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 8 Burial Ground Maps */}
          <section className="p-4 bg-[#110E0B] border border-amber-700/40 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif-title text-base font-bold text-amber-200">
                葬土八大地图（独立于仙域地图链）
              </h3>
              <span className="text-xs font-num text-amber-300/80">
                已解锁 {VOLUME8_BURIAL_MAP_CHAIN.filter((id) => state.unlockedMaps.includes(id)).length} / 8
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {VOLUME8_BURIAL_MAP_CHAIN.map((mapId) => {
                const m = VOLUME8_MAPS[mapId];
                if (!m) return null;
                const unlocked = state.unlockedMaps.includes(mapId);
                return (
                  <div
                    key={mapId}
                    className={`p-3.5 rounded-xs border space-y-2 ${
                      unlocked
                        ? 'bg-[#19140E] border-amber-700/45'
                        : 'bg-[#0E0C0A] border-[#E8E2D5]/8 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-sm text-amber-100 flex items-center gap-1.5">
                        <span>{m.name}</span>
                        {m.type === 'safe' && (
                          <span className="px-1.5 py-0.5 text-[10px] rounded bg-amber-900/70 text-amber-200">
                            葬族聚落·6职NPC
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-num text-amber-400">
                        {unlocked ? '已解锁' : '未解锁'}
                      </span>
                    </div>
                    <p className="text-xs text-[#BDB5A5]">{m.description}</p>
                    <div className="text-[11px] text-amber-300/80">
                      特产：{m.specialResources.join(' · ')}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onTravelMap(mapId)}
                        className="px-2.5 py-1 text-xs bg-amber-700 hover:bg-amber-600 disabled:opacity-40 text-[#FAF3E0] font-semibold rounded-xs cursor-pointer"
                      >
                        前往舆图
                      </button>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onOpenExplorationMap(mapId)}
                        className="px-2.5 py-1 text-xs border border-amber-600/45 text-amber-200 hover:bg-amber-700/20 disabled:opacity-40 rounded-xs cursor-pointer"
                      >
                        葬土探索与解谜
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: 生死轮回 (samsara — Burial Imprints with Positive + Negative Trade-Offs!) */}
      {tab === 'samsara' && (
        <div className="space-y-4">
          <section className="p-4 bg-[#110E0B] border border-amber-700/45 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-title text-base font-bold text-amber-100">
                  四大葬土生死印记（严守正反双面权衡 · 最多同时激活 {MAX_ACTIVE_BURIAL_IMPRINTS} 枚）
                </h2>
                <p className="text-xs text-amber-200/75 mt-0.5">
                  每枚印记均提供生死抗性、元神稳固或回血防御增幅并解锁古葬记忆，同时伴随明确的攻伐或仙气负向代价，随时可无损切换。
                </p>
              </div>
              <span className="text-xs font-num px-2.5 py-1 bg-amber-950/70 border border-amber-600/40 text-amber-200 rounded-xs">
                当前已激活：{idState.activeBurialImprints.length} / {MAX_ACTIVE_BURIAL_IMPRINTS}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {BURIAL_IMPRINTS.map((imp) => {
                const unlocked = idState.unlockedBurialImprints.includes(imp.id);
                const active = idState.activeBurialImprints.includes(imp.id);
                const haveMat = getItemCount(state, imp.requiredItemId);
                return (
                  <div
                    key={imp.id}
                    className={`p-4 rounded-xs border space-y-2.5 ${
                      active
                        ? 'bg-[#20170E] border-amber-400/70'
                        : 'bg-[#17120D] border-amber-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-sm text-amber-100">{imp.name}</div>
                      <span
                        className={`px-2 py-0.5 text-[10px] rounded-xs font-semibold ${
                          active
                            ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                            : unlocked
                              ? 'bg-[#26201A] text-[#D6CEBE]'
                              : 'bg-black/40 text-[#8E8677]'
                        }`}
                      >
                        {active ? '已激活生效' : unlocked ? '已解锁（未激活）' : '未解锁'}
                      </span>
                    </div>
                    <p className="text-xs text-[#BDB5A5]">{imp.originNote}</p>
                    <div className="p-2 bg-emerald-950/35 border border-emerald-600/30 rounded-xs text-[11px] text-emerald-200">
                      <strong>正向增益：</strong>
                      {imp.positiveEffects.summary}
                    </div>
                    <div className="p-2 bg-red-950/35 border border-red-500/35 rounded-xs text-[11px] text-red-200">
                      <strong>负向代价权衡：</strong>
                      {imp.negativeTradeoff.summary}
                    </div>
                    {unlocked && (
                      <div className="p-2 bg-black/35 border border-amber-700/30 rounded-xs text-[11px] text-amber-200/90">
                        <div className="font-semibold">已解锁古葬记忆 · {imp.unlocksMemoryTitle}</div>
                        <div className="mt-0.5 text-[#C5BCB0]">{imp.unlocksMemoryText}</div>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] font-num text-[#A8A090]">
                        {unlocked
                          ? '可随时无损启停'
                          : `解锁需 ${ITEMS[imp.requiredItemId]?.name ?? imp.requiredItemId} ×${imp.requiredItemQty}（持有 ${haveMat}）`}
                      </span>
                      <button
                        type="button"
                        data-testid={`v8-imprint-${imp.id}`}
                        disabled={!burialEntered}
                        onClick={() => onToggleBurialImprint(imp.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xs cursor-pointer disabled:opacity-40 ${
                          active
                            ? 'bg-[#35281C] hover:bg-[#463424] text-amber-200 border border-amber-500/40'
                            : 'bg-amber-700 hover:bg-amber-600 text-[#FAF3E0]'
                        }`}
                      >
                        {!unlocked ? '镌刻解锁' : active ? '暂卸印记' : '激活印记'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Burial Trials */}
          <section className="p-4 bg-[#110E0B] border border-amber-700/40 rounded-xs space-y-3">
            <h3 className="font-serif-title text-base font-bold text-amber-200">
              葬土独立试炼（失利自动安全撤回葬族聚落 · 保留 ≥60% 气血）
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {burialTrials.map((tr) => (
                <div
                  key={tr.id}
                  className="p-3.5 bg-[#19140E] border border-amber-700/35 rounded-xs flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm text-amber-100">{tr.name}</span>
                      <span className="text-[11px] font-num text-amber-300">
                        通关 {idState.clearedTrials[tr.id] ?? 0} 次
                      </span>
                    </div>
                    <p className="text-xs text-[#BDB5A5]">{tr.description}</p>
                    <div className="text-[11px] font-num text-amber-300/80">
                      推荐战力：{formatCompactCn(tr.recommendedPower)} · 奖励：葬令 +{tr.rewards.burialTokens ?? 0}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`v8-trial-${tr.id}`}
                    disabled={!burialEntered}
                    onClick={() => onRunTrial(tr.id)}
                    className="w-full py-2 text-xs font-semibold bg-amber-700 hover:bg-amber-600 disabled:opacity-40 text-[#FAF3E0] rounded-xs cursor-pointer"
                  >
                    挑战葬土试炼
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 6: 仙道法则 (laws — Strictly Passive Comprehension!) */}
      {tab === 'laws' && (
        <section className="p-4 bg-[#101A23] border border-cyan-400/30 rounded-xs space-y-4">
          <div>
            <h2 className="font-serif-title text-base font-bold text-cyan-100">
              六大仙道法则参悟（Lv.0–5 · 纯被动道韵体系，绝不塞入战斗技能栏）
            </h2>
            <p className="text-xs text-[#A8A090] mt-1">
              覆盖时间、空间、生命、毁灭、生死、五行六大本源法则，全面提升修炼效率、攻防气血与高阶区域适应力。
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {IMMORTAL_LAWS.map((law) => {
              const lv = idState.lawLevels[law.id] ?? 0;
              const nextQty = law.baseCostQty + lv;
              const haveMat = getItemCount(state, law.costItemId);
              const maxed = lv >= law.maxLevel;
              return (
                <div
                  key={law.id}
                  className="p-4 bg-[#152330] border border-cyan-400/25 rounded-xs flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#F5EFE3]">{law.name}</span>
                      <span className="px-2 py-0.5 text-[11px] font-num bg-cyan-950/70 text-cyan-200 border border-cyan-400/30 rounded-xs">
                        Lv.{lv} / {law.maxLevel}
                      </span>
                    </div>
                    <p className="text-xs text-[#BDB5A5]">{law.summary}</p>
                    <div className="text-[11px] font-num text-cyan-200/85 space-y-0.5">
                      <div>
                        每级被动：修炼 +{(law.cultivationPctPerLevel * 100).toFixed(1)}% · 攻 +
                        {(law.atkPctPerLevel * 100).toFixed(1)}% · 防 +
                        {(law.defPctPerLevel * 100).toFixed(1)}% · 血 +
                        {(law.hpPctPerLevel * 100).toFixed(1)}%
                      </div>
                      <div className="text-[#7EC8A7]">
                        定位：纯被动法则感悟（不占用主动战斗技能栏）
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-num text-[#A8A090]">
                      {maxed
                        ? '本法则已参悟至圆满（Lv.5）'
                        : `参悟消耗：${ITEMS[law.costItemId]?.name ?? law.costItemId} ×${nextQty}（持有 ${haveMat}）`}
                    </div>
                    <button
                      type="button"
                      data-testid={`v8-law-${law.id}`}
                      disabled={!entered || maxed}
                      onClick={() => onStudyLaw(law.id)}
                      className="w-full py-2 text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-[#07131B] rounded-xs cursor-pointer"
                    >
                      {maxed ? '已圆满' : `参悟至 Lv.${lv + 1}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 7: 仙器修复 (artifacts — 5-Stage Growth!) */}
      {tab === 'artifacts' && (
        <section className="p-4 bg-[#131822] border border-[#C9A96E]/35 rounded-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                三大古仙器五阶段修复成长（修复 → 认主 → 温养[万物土] → 法则共鸣 → 特殊觉醒）
              </h2>
              <p className="text-xs text-[#A8A090] mt-0.5">
                本卷严格限定为「残破可成长仙器」，绝不直接发放顶级仙王兵器，避免破坏长期养成与原著战力层级。
              </p>
            </div>
            <span className="px-2.5 py-1 text-[11px] bg-[#1D2430] border border-[#C9A96E]/35 text-[#E2C896] rounded-xs">
              边界标识：非顶级仙王兵器
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {IMMORTAL_ARTIFACTS.map((art) => {
              const curStage = idState.artifactStages[art.id] ?? 0;
              const nextStage = curStage < 5 ? art.stages[curStage] : null;
              return (
                <div
                  key={art.id}
                  className="p-4 bg-[#191F2B] border border-[#C9A96E]/30 rounded-xs flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-[#F5EFE3]">{art.name}</span>
                      <span className="text-xs font-num text-[#E2C896]">
                        阶段 {curStage} / 5
                      </span>
                    </div>
                    <p className="text-xs text-[#BDB5A5]">{art.description}</p>
                    <div className="grid grid-cols-5 gap-1">
                      {art.stages.map((st) => (
                        <div
                          key={st.stage}
                          className={`px-1 py-1 text-center text-[10px] rounded-xs border ${
                            curStage >= st.stage
                              ? 'bg-[#C9A96E]/25 border-[#C9A96E]/60 text-[#F5EFE3] font-semibold'
                              : 'bg-[#11151D] border-[#E8E2D5]/8 text-[#787266]'
                          }`}
                        >
                          {st.stageLabel}
                        </div>
                      ))}
                    </div>
                    {nextStage ? (
                      <div className="p-2.5 bg-[#12161F] border border-[#E8E2D5]/10 rounded-xs text-[11px] space-y-1">
                        <div className="font-semibold text-[#E2C896]">
                          下一阶：第 {nextStage.stage} 阶「{nextStage.stageLabel}」
                        </div>
                        <div className="text-[#BDB5A5]">
                          需材料：
                          {nextStage.requiredItems
                            .map(
                              (req) =>
                                `${ITEMS[req.itemId]?.name ?? req.itemId} ×${req.count}(持有${getItemCount(state, req.itemId)})`
                            )
                            .join('、')}
                        </div>
                        {nextStage.requiredLawId && (
                          <div className="text-cyan-200">
                            需法则：{IMMORTAL_LAWS.find((l) => l.id === nextStage.requiredLawId)?.name} Lv.
                            {nextStage.requiredLawLevel ?? 1}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-2.5 bg-emerald-950/35 border border-emerald-500/35 rounded-xs text-[11px] text-emerald-200">
                        本器已完成五阶段特殊觉醒！
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid={`v8-artifact-${art.id}`}
                    disabled={!entered || !nextStage}
                    onClick={() => onAdvanceArtifact(art.id)}
                    className="w-full py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BA80] disabled:opacity-40 text-[#111317] rounded-xs cursor-pointer"
                  >
                    {nextStage ? `推进第 ${nextStage.stage} 阶：${nextStage.stageLabel}` : '已达五阶觉醒'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 8: 长生古路 (longevityRoad — Dual-Line Convergence Front Section + Sealed Sea of Realms!) */}
      {tab === 'longevityRoad' && (
        <div className="space-y-4">
          {/* Sealed Boundary Banner */}
          <div className="p-4 bg-[#191214] border border-red-500/40 rounded-xs flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <div className="font-bold text-red-200">
                第八卷终极封印声明：本卷仅开放【长生古路·前段】，完整界海、终极古地与尸骸仙帝严格封印
              </div>
              <p className="text-[#C7B8B8]">
                长生古路前段用于汇合仙域与葬土双线探索成果，记录通往界海的初步坐标（flag_v9_sea_of_realms_coords），为后续卷保留完整空间，绝不提前剧透或开放完整界海/终极古地。
              </p>
            </div>
          </div>

          {/* Dual-Line Convergence Gate */}
          <section className="p-4 bg-[#141A22] border border-[#C9A96E]/35 rounded-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                  隐藏区域【长生古路·前段】双线交汇解锁门槛
                </h2>
                <p className="text-xs text-[#A8A090] mt-0.5">
                  必须同时完成仙域核心探索、葬土核心探索、六大仙道法则总阶 ≥ 3 且拥有 1 阶以上仙器或已解锁葬土印记。
                </p>
              </div>
              {!idState.longevityRoadUnlocked ? (
                <button
                  type="button"
                  data-testid="unlock-longevity-road-btn"
                  disabled={!entered}
                  onClick={onUnlockLongevityRoad}
                  className="px-4 py-2 text-xs font-bold bg-[#C9A96E] hover:bg-[#D9BA82] disabled:opacity-40 text-[#111317] rounded-xs cursor-pointer shrink-0"
                >
                  合璧双印开启长生古路·前段
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onTravelMap(VOLUME8_LONGEVITY_ROAD_MAP_ID)}
                    className="px-3 py-1.5 text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-[#07131B] rounded-xs cursor-pointer"
                  >
                    前往长生古路·前段
                  </button>
                  <button
                    type="button"
                    data-testid="advance-longevity-road-btn"
                    disabled={idState.longevityRoadStage >= 5}
                    onClick={onAdvanceLongevityRoad}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D9BA82] disabled:opacity-40 text-[#111317] rounded-xs cursor-pointer"
                  >
                    {idState.longevityRoadStage >= 5
                      ? '前段 5 阶已全部勘测'
                      : `勘测第 ${idState.longevityRoadStage + 1}/5 段`}
                  </button>
                </div>
              )}
            </div>

            {!idState.longevityRoadUnlocked && (
              <ul className="space-y-1 text-xs bg-black/25 p-3 rounded-xs border border-[#C9A96E]/25">
                {roadCheck.checks.map((c, i) => (
                  <li key={i} className={c.met ? 'text-[#7EC8A7]' : 'text-[#E89B8E]'}>
                    {c.met ? '✓' : '✗'} {c.label} — {c.detail}
                  </li>
                ))}
              </ul>
            )}

            {/* 5 Front-Section Stages */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5 pt-1">
              {LONGEVITY_ROAD_STAGES.map((st) => {
                const done = idState.longevityRoadStage >= st.stage;
                return (
                  <div
                    key={st.id}
                    className={`p-3 rounded-xs border space-y-1.5 text-xs ${
                      done
                        ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-100'
                        : 'bg-[#19202B] border-[#E8E2D5]/10 text-[#BDB5A5]'
                    }`}
                  >
                    <div className="font-bold">
                      {st.stage}/5 · {st.title}
                    </div>
                    <p className="text-[11px] opacity-85">{st.summary}</p>
                    <div className="text-[10px] font-num text-[#E2C896]">
                      需法则总阶 ≥ {st.requiredLawTotalLevel} ·{' '}
                      {st.requiredItems
                        .map((r) => `${ITEMS[r.itemId]?.name ?? r.itemId}×${r.count}`)
                        .join('+')}
                    </div>
                  </div>
                );
              })}
            </div>

            {idState.seaOfRealmsCoordsDiscovered && (
              <div className="p-3 bg-cyan-950/40 border border-cyan-400/40 rounded-xs text-xs text-cyan-200">
                ✓ 界海初步星标已归档（flag_v9_sea_of_realms_coords）！完整界海（fullSeaOfRealmsSealed=true）与终极古地（ultimateAncientLandSealed=true）继续严格封印，静待后续纪元篇章。
              </div>
            )}
          </section>

          {/* Longevity Road Front Trial */}
          {roadTrials.map((tr) => (
            <section
              key={tr.id}
              className="p-4 bg-[#141A22] border border-cyan-400/25 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="font-bold text-sm text-[#F5EFE3]">{tr.name}</div>
                <p className="text-xs text-[#BDB5A5]">{tr.description}</p>
                <div className="text-[11px] font-num text-cyan-300">
                  推荐战力：{formatCompactCn(tr.recommendedPower)} · 通关次数：{idState.clearedTrials[tr.id] ?? 0}
                </div>
              </div>
              <button
                type="button"
                data-testid={`v8-trial-${tr.id}`}
                disabled={!idState.longevityRoadUnlocked}
                onClick={() => onRunTrial(tr.id)}
                className="px-4 py-2 text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-[#07131B] rounded-xs cursor-pointer shrink-0"
              >
                挑战长生古路前段试炼
              </button>
            </section>
          ))}
        </div>
      )}

      {/* TAB 9: 古史档案 (archives — Canon Protection + Non-Challengeable Immortal King / Burial King Projections!) */}
      {tab === 'archives' && (
        <div className="space-y-4">
          {/* Immortal King & Burial King Non-Challengeable Historical Projections */}
          <section className="p-4 bg-[#181316] border border-amber-500/45 rounded-xs space-y-3">
            <div className="flex items-center gap-2 text-base font-serif-title font-bold text-amber-200">
              <Crown className="w-4 h-4 text-amber-400" />
              仙王与葬王绝对威压边界（仅限古史遗迹远观 · 严禁挑战 / 攻击 / 刷取 / 掉落顶级王器）
            </div>
            <p className="text-xs text-[#C7BDB0]">
              真正的仙王、葬王、准仙帝与尸骸仙帝在本卷绝不作为普通怪或可击败目标出现。下方仅开放两处岁月投影远观事件，触发 Tier 6 境界威压叙事与法则感悟，绝无战斗面板或挑战按钮。
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Object.values(VOLUME8_SOVEREIGN_PROJECTIONS).map((proj) => {
                const observed = idState.observedProjections.includes(proj.id);
                return (
                  <div
                    key={proj.id}
                    data-testid={`v8-proj-card-${proj.id}`}
                    className="p-4 bg-[#20191C] border border-amber-500/35 rounded-xs space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-amber-100">{proj.sovereignName}</span>
                      <span className="px-2 py-0.5 text-[10px] bg-red-950/70 text-red-200 border border-red-500/40 rounded-xs">
                        不可挑战 · 非真身
                      </span>
                    </div>
                    <div className="text-[11px] text-amber-300/85">{proj.projectionBadge}</div>
                    <p className="text-xs text-[#BDB5A5]">{proj.canonBoundaryNote}</p>
                    <button
                      type="button"
                      data-testid={`v8-observe-proj-${proj.id}`}
                      disabled={!entered}
                      onClick={() => onObserveProjection(proj.id)}
                      className="w-full py-2 text-xs font-semibold bg-amber-700/85 hover:bg-amber-600 disabled:opacity-40 text-[#FAF3E0] rounded-xs cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {observed ? '再次远观岁月余韵（触发威压叙事）' : '远观岁月遗韵（仅观史，绝不交战）'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 5 Historical Character Archives */}
          <section className="p-4 bg-[#141821] border border-[#C9A96E]/30 rounded-xs space-y-3">
            <div className="flex items-center gap-2 text-base font-serif-title font-bold text-[#E2C896]">
              <ScrollText className="w-4 h-4" />
              第八卷原著人物保护与古史人物档案（石昊 / 孟天正 / 曹雨生 / 墨渊 / 青衡）
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {VOLUME8_HISTORICAL_ARCHIVES.map((arch) => {
                const stg = idState.archiveStages[arch.id] ?? 0;
                const maxed = stg >= arch.stages.length;
                const latestStage = stg > 0 ? arch.stages[stg - 1] : null;
                return (
                  <div
                    key={arch.id}
                    className="p-3.5 bg-[#1A1F2A] border border-[#E8E2D5]/10 rounded-xs flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#F5EFE3]">{arch.displayName}</span>
                        <span className="text-[11px] font-num text-[#E2C896]">
                          档案 {stg} / {arch.stages.length}
                        </span>
                      </div>
                      <div className="text-[11px] text-cyan-300/85">{arch.roleTitle}</div>
                      <p className="text-xs text-[#BDB5A5]">{arch.summary}</p>
                      <div className="text-[11px] text-emerald-300/85 flex items-start gap-1">
                        <Shield className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{arch.canonBoundaryNote}</span>
                      </div>
                      {latestStage && (
                        <div className="p-2 bg-black/30 border border-[#C9A96E]/20 rounded-xs text-[11px] text-[#E2C896]">
                          <strong>{latestStage.title}：</strong>
                          {latestStage.dialogue}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      data-testid={`v8-archive-${arch.id}`}
                      disabled={!entered || maxed}
                      onClick={() => onAdvanceArchive(arch.id)}
                      className="w-full py-1.5 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D9BA82] disabled:opacity-40 text-[#111317] rounded-xs cursor-pointer"
                    >
                      {maxed ? '全部档案已归档' : `记录第 ${stg + 1} 阶段古史档案`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
