import React, { useMemo, useState } from 'react';
import { MONSTERS } from '../game/data/maps';
import { getRealmByIndex } from '../game/data/realms';
import {
  MOD_TALENT_CHAINS_META,
  TALENT_CHAIN_IDS_MAP,
  TALENT_TIER_META,
  TALENT_TIER_ORDER,
  TALENTS,
} from '../game/data/talentsData';
import { formatCompactCn } from '../game/format';
import { getDisplayMonster, isModEnabled } from '../game/systems/modSystem';
import {
  canUnlockTalent,
  countOwnedTalentsByTier,
  getTalentStatBonuses,
  getVisibleTalents,
} from '../game/systems/talentsSystem';
import { GameState, TalentBonuses, TalentTier } from '../game/types';

interface TalentsViewProps {
  state: GameState;
  onUnlockTalent: (talentId: string) => void;
  onToggleTalent: (talentId: string) => void;
  onComprehendTalent: (talentId: string) => void;
}

type StatusFilter = 'all' | 'unlockable' | 'owned' | 'active';

const PAGE_SIZE = 24;

const TIER_COLORS: Record<TalentTier, string> = {
  R: '#A8A29E',
  SR: '#67B996',
  SSR: '#5CB8E6',
  UR: '#B78CFF',
  EX: '#E2C896',
  'EX+': '#F2994A',
  'EX++': '#F27474',
  'EX+++': '#FF6B6B',
  UEX: '#FFD700',
};

function formatBonusTags(b: TalentBonuses): string[] {
  const out: string[] = [];
  if (b.atkPct) out.push(`攻击 +${(b.atkPct * 100).toFixed(0)}%`);
  if (b.maxHpPct) out.push(`气血 +${(b.maxHpPct * 100).toFixed(0)}%`);
  if (b.defPct) out.push(`防御 +${(b.defPct * 100).toFixed(0)}%`);
  if (b.maxQiPct) out.push(`灵力 +${(b.maxQiPct * 100).toFixed(0)}%`);
  if (b.hitRatePct) out.push(`命中 +${(b.hitRatePct * 100).toFixed(0)}%`);
  if (b.critDmgPct) out.push(`暴伤 +${(b.critDmgPct * 100).toFixed(0)}%`);
  if (b.cultivationRatePct) out.push(`修速 +${(b.cultivationRatePct * 100).toFixed(0)}%`);
  if (b.skillXpMultPct) out.push(`技经 +${(b.skillXpMultPct * 100).toFixed(0)}%`);
  if (b.spiritSensePct) out.push(`神识 +${(b.spiritSensePct * 100).toFixed(0)}%`);
  if (b.dodgeRatePct) out.push(`闪避 +${(b.dodgeRatePct * 100).toFixed(0)}%`);
  if (b.critRateFlat) out.push(`暴击 +${(b.critRateFlat * 100).toFixed(1)}%`);
  return out;
}

export const TalentsView: React.FC<TalentsViewProps> = ({
  state,
  onUnlockTalent,
  onToggleTalent,
  onComprehendTalent,
}) => {
  const [selectedTier, setSelectedTier] = useState<'all' | TalentTier>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [selectedChainId, setSelectedChainId] = useState<string>('yuanshi_chain');
  const [filterBySelectedChain, setFilterBySelectedChain] = useState<boolean>(false);

  const pzModEnabled = isModEnabled(state, 'perfect_zhetian');
  const entries = state.talents?.entries ?? {};
  const visibleTalents = useMemo(() => getVisibleTalents(state), [state]);
  const aggBonuses = useMemo(() => getTalentStatBonuses(state), [state]);

  const checkById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof canUnlockTalent>>();
    for (const t of visibleTalents) {
      map.set(t.id, canUnlockTalent(state, t.id));
    }
    return map;
  }, [state, visibleTalents]);

  const tierCounts = useMemo(() => {
    const counts: Record<TalentTier, number> = {
      R: 0,
      SR: 0,
      SSR: 0,
      UR: 0,
      EX: 0,
      'EX+': 0,
      'EX++': 0,
      'EX+++': 0,
      UEX: 0,
    };
    for (const t of visibleTalents) {
      counts[t.tier] += 1;
    }
    return counts;
  }, [visibleTalents]);

  const ownedCount = visibleTalents.filter((t) => Boolean(entries[t.id]?.unlocked)).length;
  const activeCount = visibleTalents.filter(
    (t) => Boolean(entries[t.id]?.unlocked && entries[t.id]?.active)
  ).length;
  const unlockableCount = visibleTalents.filter(
    (t) => !entries[t.id]?.unlocked && Boolean(checkById.get(t.id)?.canUnlock)
  ).length;
  const ex3Owned = countOwnedTalentsByTier(state, 'EX+++');
  const uexOwned = countOwnedTalentsByTier(state, 'UEX');

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const activeChainMeta =
    MOD_TALENT_CHAINS_META.find((c) => c.id === selectedChainId) ?? MOD_TALENT_CHAINS_META[0];
  const activeChainIds = TALENT_CHAIN_IDS_MAP[activeChainMeta.id] ?? [];

  const filtered = useMemo(() => {
    return visibleTalents.filter((t) => {
      if (pzModEnabled && filterBySelectedChain && t.chainGroup !== activeChainMeta.id) {
        return false;
      }
      if (selectedTier !== 'all' && t.tier !== selectedTier) return false;
      const prog = entries[t.id];
      const owned = Boolean(prog?.unlocked);
      if (statusFilter === 'owned' && !owned) return false;
      if (statusFilter === 'active' && !(owned && prog?.active)) return false;
      if (statusFilter === 'unlockable' && (owned || !checkById.get(t.id)?.canUnlock)) return false;
      if (trimmedQuery) {
        const hay = `${t.name} ${t.description} ${t.unlockSource} ${t.effectSummary}`.toLowerCase();
        if (!hay.includes(trimmedQuery)) return false;
      }
      return true;
    });
  }, [
    visibleTalents,
    pzModEnabled,
    filterBySelectedChain,
    activeChainMeta.id,
    selectedTier,
    statusFilter,
    trimmedQuery,
    entries,
    checkById,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const aggTags = formatBonusTags(aggBonuses);

  const handleTierChange = (tier: 'all' | TalentTier) => {
    setSelectedTier(tier);
    setPage(1);
  };

  const handleStatusChange = (next: StatusFilter) => {
    setStatusFilter(next);
    setPage(1);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">
            天赋神通 · 九阶无上道法
          </h1>
          <p className="text-xs text-[#A8A090] mt-1">
            品阶由低至高分为 R → SR → SSR → UR → EX → EX+ → EX++ → EX+++ → UEX。凡高于 SR 阶之绝世宝术与无上帝经皆不可仅凭境界直接觉醒，须完成对应古迹探索、隐藏机缘、古史解谜或强敌试炼方可领悟。
          </p>
        </div>
        <div className="text-xs text-[#A8A090] font-num shrink-0 text-left sm:text-right">
          <div>
            已觉醒 <strong className="text-[#E2C896]">{ownedCount}</strong> / {visibleTalents.length} 门 ·
            催动中 <strong className="text-[#67B996]">{activeCount}</strong> 门
          </div>
          <div className="mt-0.5">
            EX+++ <strong className="text-[#FF7875]">{ex3Owned}/{tierCounts['EX+++']}</strong> · UEX{' '}
            <strong className="text-[#FFD700]">{uexOwned}/{tierCounts.UEX}</strong>
          </div>
        </div>
      </div>

      {/* Active Aggregated Talent Bonuses Summary */}
      <section className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#E2C896] tracking-wider">
            当前已催动神通总加成（实时生效于角色面板与挂机修炼）
          </h2>
          <span className="font-num text-[11px] text-[#8E8677]">
            修为 {formatCompactCn(Math.floor(state.cultivationXp))} · 灵石{' '}
            {formatCompactCn(state.spiritRoot.spiritStones)}
          </span>
        </div>
        {aggTags.length === 0 ? (
          <div className="text-xs text-[#787266]">
            尚未催动任何天赋神通，请先觉醒下方 R 阶起手神通或完成古迹探索开启长生演化之路。
          </div>
        ) : (
          <div className="flex flex-wrap gap-2 text-xs font-num">
            {aggTags.map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-1 bg-[#1A202B] border border-[#C9A96E]/25 text-[#E2C896] rounded-xs"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Mod Exclusive: 8 Major Talent Evolution Chains Tracker */}
      {pzModEnabled && (
        <section
          data-testid="tahua-evolution-chain"
          className="p-4 bg-[#17151D] border border-[#C9A96E]/35 rounded-xs space-y-3.5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div>
              <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                太古八大神通演化主线 · 古史探索传承链
              </h2>
              <p className="text-[11px] text-[#A8A090] mt-0.5">
                包含他化自在（13阶）与七大十一阶体系：原始真解、不灭肉身道、太古剑诀、六道轮回天功、仙道天帝、不灭天功与仙道无始。每条线路皆有独立定位、终极特性与克制关系。
              </p>
            </div>
            <button
              type="button"
              data-testid="chain-filter-toggle"
              onClick={() => {
                setFilterBySelectedChain((prev) => !prev);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs rounded-xs border cursor-pointer whitespace-nowrap self-start lg:self-auto ${
                filterBySelectedChain
                  ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                  : 'bg-[#1D222E] text-[#E2C896] border-[#C9A96E]/40 hover:border-[#C9A96E]'
              }`}
            >
              {filterBySelectedChain ? '已筛选：仅看当前演化链（点击还原）' : '下方列表仅看当前演化链'}
            </button>
          </div>

          {/* 8-Chain Selector Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {MOD_TALENT_CHAINS_META.map((chain) => {
              const ids = TALENT_CHAIN_IDS_MAP[chain.id] ?? [];
              const done = ids.filter((id) => Boolean(entries[id]?.unlocked)).length;
              const isSelected = activeChainMeta.id === chain.id;
              return (
                <button
                  key={chain.id}
                  type="button"
                  data-testid={`chain-tab-${chain.id}`}
                  onClick={() => {
                    setSelectedChainId(chain.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#23202E] font-bold text-[#F5EFE3]'
                      : 'bg-[#13161E] text-[#A8A090] border-[#E8E2D5]/10 hover:text-[#F5EFE3]'
                  }`}
                  style={{
                    borderColor: isSelected ? chain.accentColor : undefined,
                  }}
                >
                  <span style={{ color: isSelected ? chain.accentColor : undefined }}>
                    {chain.shortName}
                  </span>
                  <span className="font-num ml-1.5 text-[11px] opacity-80">
                    {done}/{ids.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Chain Header & Positioning / Counter Metadata */}
          <div className="p-3 bg-[#12141C] border border-[#E8E2D5]/10 rounded-xs space-y-1.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  data-testid="active-chain-title"
                  className="font-serif-title text-sm font-bold"
                  style={{ color: activeChainMeta.accentColor }}
                >
                  {activeChainMeta.name}
                </h3>
                <span className="text-[11px] px-2 py-0.5 bg-[#1B1F2A] border border-[#E8E2D5]/10 text-[#D6CEBE] rounded-xs">
                  {activeChainMeta.positioning}
                </span>
              </div>
              <span className="font-num text-xs shrink-0" style={{ color: activeChainMeta.accentColor }}>
                演化进度 {activeChainIds.filter((id) => Boolean(entries[id]?.unlocked)).length} /{' '}
                {activeChainIds.length}
              </span>
            </div>
            <p className="text-[11px] text-[#BDB5A5] leading-relaxed">{activeChainMeta.description}</p>
            <div className="text-[11px] text-[#E2C896]/90 leading-relaxed">
              {activeChainMeta.ultimateNote}
            </div>
            <div className="text-[11px] text-[#8E8677]">{activeChainMeta.counterNote}</div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {activeChainIds.map((id, idx) => {
              const def = TALENTS[id];
              if (!def) return null;
              const prog = entries[id];
              const owned = Boolean(prog?.unlocked);
              const check = checkById.get(id) ?? canUnlockTalent(state, id);
              const color = TIER_COLORS[def.tier];
              return (
                <div
                  key={id}
                  className={`p-2 rounded-xs border text-[11px] space-y-1 ${
                    owned
                      ? 'bg-[#1D2621] border-[#4C9A7A]/55'
                      : check.canUnlock
                        ? 'bg-[#242016] border-[#FFD700]/55'
                        : 'bg-[#13161D] border-[#E8E2D5]/8 opacity-85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-num">
                    <span className="text-[#8E8677]">#{idx + 1}</span>
                    <span className="font-bold" style={{ color }}>
                      {def.tier}
                    </span>
                  </div>
                  <div className="font-semibold text-[#F5EFE3] leading-tight line-clamp-2">
                    {def.name}
                  </div>
                  <div className="text-[10px]">
                    {owned ? (
                      <span className="text-[#67B996] font-num">
                        已觉醒 {Math.floor(prog?.comprehension ?? 0)}%
                      </span>
                    ) : check.canUnlock ? (
                      <button
                        type="button"
                        onClick={() => onUnlockTalent(id)}
                        className="text-[#FFD700] underline cursor-pointer"
                      >
                        立即演化
                      </button>
                    ) : (
                      <span className="text-[#787266]">待探索解锁</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Tier Filter, Search & Status Filter Bar */}
      <div className="space-y-3 border-b border-[#E8E2D5]/10 pb-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => handleTierChange('all')}
            className={`px-3 py-1.5 text-xs rounded-xs border cursor-pointer transition-colors ${
              selectedTier === 'all'
                ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                : 'bg-[#151921] text-[#BDB5A5] border-[#E8E2D5]/10 hover:text-[#F5EFE3]'
            }`}
          >
            全部 ({visibleTalents.length})
          </button>
          {TALENT_TIER_ORDER.map((tier) => {
            const count = tierCounts[tier];
            const color = TIER_COLORS[tier];
            const active = selectedTier === tier;
            return (
              <button
                key={tier}
                type="button"
                data-testid={`talent-tier-${tier}`}
                onClick={() => handleTierChange(tier)}
                className={`px-2.5 py-1.5 text-xs font-num rounded-xs border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#202634] font-bold'
                    : 'bg-[#151921] border-[#E8E2D5]/10 hover:border-[#C9A96E]/45'
                }`}
                style={{
                  color,
                  borderColor: active ? color : undefined,
                }}
              >
                {tier} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `全部状态 (${filtered.length})` },
                { id: 'unlockable', label: `可立即觉醒 (${unlockableCount})` },
                { id: 'owned', label: `已觉醒 (${ownedCount})` },
                { id: 'active', label: `催动中 (${activeCount})` },
              ] as Array<{ id: StatusFilter; label: string }>
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                data-testid={`talent-status-${btn.id}`}
                onClick={() => handleStatusChange(btn.id)}
                className={`px-2.5 py-1 text-xs rounded-xs border cursor-pointer transition-colors ${
                  statusFilter === btn.id
                    ? 'bg-[#252C3B] text-[#E2C896] border-[#C9A96E]/60 font-semibold'
                    : 'bg-[#13171F] text-[#9E9788] border-[#E8E2D5]/10 hover:text-[#E8E2D5]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              data-testid="talent-search-input"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="搜索神通名、探索地图或解锁条件..."
              className="w-full sm:w-64 px-2.5 py-1.5 text-xs bg-[#11151C] border border-[#E8E2D5]/15 focus:border-[#C9A96E] rounded-xs text-[#F5EFE3] placeholder:text-[#6E685D] outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="px-2 py-1.5 text-xs bg-[#1A202B] text-[#BDB5A5] hover:text-[#F5EFE3] border border-[#E8E2D5]/10 rounded-xs cursor-pointer"
              >
                清空
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Talents Catalog Grid (Paginated) */}
      {pageItems.length === 0 ? (
        <div className="p-8 text-center bg-[#151921] border border-[#E8E2D5]/10 rounded-xs text-xs text-[#8E8677]">
          当前筛选条件下未找到匹配的天赋神通。
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {pageItems.map((talent) => {
            const prog = entries[talent.id];
            const owned = Boolean(prog?.unlocked);
            const meta = TALENT_TIER_META[talent.tier];
            const color = TIER_COLORS[talent.tier];
            const check = checkById.get(talent.id) ?? canUnlockTalent(state, talent.id);
            const bonusTags = formatBonusTags(talent.bonuses);
            const prereqDef = talent.prereqTalentId ? TALENTS[talent.prereqTalentId] : undefined;
            const bossName = talent.dropBossId
              ? (getDisplayMonster(state, talent.dropBossId)?.name ??
                MONSTERS[talent.dropBossId]?.name ??
                talent.dropBossId)
              : undefined;
            const tierIdx = TALENT_TIER_ORDER.indexOf(talent.tier);
            const compreCost = Math.max(500, Math.floor(800 * Math.pow(3.2, Math.max(0, tierIdx))));
            const effScale =
              talent.tier === 'UEX'
                ? 1
                : owned
                  ? 0.6 + 0.4 * Math.min(1, Math.max(0, (prog?.comprehension ?? 0) / 100))
                  : 1;

            return (
              <div
                key={talent.id}
                data-testid={`talent-card-${talent.id}`}
                className={`p-4 rounded-xs border flex flex-col justify-between gap-3 ${
                  owned && prog?.active
                    ? 'bg-[#18211E] border-[#4C9A7A]/50'
                    : owned
                      ? 'bg-[#171B24] border-[#C9A96E]/35'
                      : check.canUnlock
                        ? 'bg-[#1B1A16] border-[#C9A96E]/45'
                        : 'bg-[#151921] border-[#E8E2D5]/10'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="px-1.5 py-0.5 text-[11px] font-num font-bold rounded-xs border"
                          style={{
                            color,
                            borderColor: `${color}66`,
                            backgroundColor: `${color}18`,
                          }}
                        >
                          {talent.tier}
                        </span>
                        <h3 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                          {talent.name}
                        </h3>
                        {talent.unique && (
                          <span className="text-[10px] px-1.5 py-0.5 bg-[#FFD700]/15 border border-[#FFD700]/45 text-[#FFD700] rounded-xs">
                            唯一不可重复
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#8E8677] mt-0.5">
                        品阶：{meta.label}
                        {talent.minRealmIndex !== undefined &&
                          ` · 需求境界：${getRealmByIndex(talent.minRealmIndex).fullName}`}
                        {prereqDef &&
                          ` · 前置：${prereqDef.name}（感悟≥${talent.prereqComprehension ?? 100}%）`}
                      </div>
                    </div>
                    {owned && prog && (
                      <span className="font-num text-xs text-[#67B996] shrink-0">
                        感悟 {Math.floor(prog.comprehension)}%
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#D6CEBE] leading-relaxed">{talent.description}</p>
                  <div className="text-[11px] text-[#E2C896]/90 bg-[#11151C] border border-[#C9A96E]/15 px-2.5 py-1.5 rounded-xs">
                    {talent.effectSummary}
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px] font-num">
                    {bonusTags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 bg-[#11151C] border border-[#E8E2D5]/10 text-[#E2C896] rounded-xs"
                      >
                        {tag}
                      </span>
                    ))}
                    {owned && talent.tier !== 'UEX' && (
                      <span className="px-2 py-0.5 bg-[#13221C] border border-[#4C9A7A]/35 text-[#7EC8A7] rounded-xs">
                        当前发挥 {(effScale * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>

                  {!owned && (
                    <div className="text-[11px] text-[#A8A090] pt-1.5 border-t border-[#E8E2D5]/6 space-y-1.5">
                      {talent.obtainMode === 'boss_drop' ? (
                        <div className="text-[#E07A68]">
                          专属掉落神通：击败【{bossName ?? talent.unlockSource}】概率领悟
                        </div>
                      ) : (
                        <div>获取途径：{talent.unlockSource}</div>
                      )}
                      {check.checks.length > 0 && (
                        <div className="space-y-1 bg-[#11151C] border border-[#E8E2D5]/8 rounded-xs p-2">
                          {check.checks.map((item, idx) => (
                            <div
                              key={`${talent.id}-chk-${idx}`}
                              className="flex items-center justify-between gap-2 text-[11px]"
                            >
                              <span
                                className={item.met ? 'text-[#67B996]' : 'text-[#D0B49F]'}
                              >
                                {item.met ? '✓' : '✗'} {item.label}
                              </span>
                              <span
                                className={`font-num shrink-0 ${
                                  item.met ? 'text-[#67B996]' : 'text-[#E07A68]'
                                }`}
                              >
                                {item.detail}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {owned && prog && prog.comprehension < 100 && (
                    <div className="space-y-1 pt-1 border-t border-[#E8E2D5]/6">
                      <div className="flex justify-between text-[11px] font-num text-[#8E8677]">
                        <span>神通感悟度（战斗击杀亦可缓慢增长）</span>
                        <span>{Math.floor(prog.comprehension)}% / 100%</span>
                      </div>
                      <div className="h-1.5 bg-[#0F1218] rounded-xs overflow-hidden">
                        <div
                          className="h-full bg-[#C9A96E]"
                          style={{
                            width: `${Math.min(100, Math.max(0, prog.comprehension))}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8E2D5]/6">
                  {!owned ? (
                    talent.obtainMode === 'boss_drop' ? (
                      <span className="text-xs text-[#8E8677]">仅由高阶首领掉落领悟</span>
                    ) : (
                      <button
                        type="button"
                        disabled={!check.canUnlock}
                        onClick={() => onUnlockTalent(talent.id)}
                        className="px-3.5 py-1.5 text-xs font-semibold rounded-xs bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#232833] disabled:text-[#6E685D] text-[#111317] cursor-pointer whitespace-nowrap"
                      >
                        觉醒领悟
                      </button>
                    )
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onToggleTalent(talent.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xs border cursor-pointer whitespace-nowrap ${
                          prog?.active
                            ? 'bg-[#4C9A7A] text-[#0D1114] border-[#4C9A7A]'
                            : 'bg-[#1D232E] text-[#E2C896] border-[#C9A96E]/40 hover:bg-[#C9A96E] hover:text-[#111317]'
                        }`}
                      >
                        {prog?.active ? '催动中（点击收敛）' : '催动生效'}
                      </button>
                      {prog && prog.comprehension < 100 ? (
                        <button
                          type="button"
                          onClick={() => onComprehendTalent(talent.id)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-xs bg-[#222836] hover:bg-[#C9A96E] hover:text-[#111317] text-[#E2C896] border border-[#C9A96E]/35 cursor-pointer whitespace-nowrap"
                        >
                          参悟 +20%（{formatCompactCn(compreCost)} 修为）
                        </button>
                      ) : (
                        <span className="text-xs text-[#67B996] font-semibold">感悟已臻圆满</span>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div
          data-testid="talent-pagination"
          className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8E2D5]/10 text-xs text-[#A8A090]"
        >
          <span className="font-num">
            第 {safePage} / {totalPages} 页 · 共 {filtered.length} 门神通
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage(1)}
              className="px-2.5 py-1 bg-[#151921] border border-[#E8E2D5]/15 rounded-xs disabled:opacity-40 hover:border-[#C9A96E] cursor-pointer"
            >
              首页
            </button>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 bg-[#151921] border border-[#E8E2D5]/15 rounded-xs disabled:opacity-40 hover:border-[#C9A96E] cursor-pointer"
            >
              上一页
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 bg-[#151921] border border-[#E8E2D5]/15 rounded-xs disabled:opacity-40 hover:border-[#C9A96E] cursor-pointer"
            >
              下一页
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage(totalPages)}
              className="px-2.5 py-1 bg-[#151921] border border-[#E8E2D5]/15 rounded-xs disabled:opacity-40 hover:border-[#C9A96E] cursor-pointer"
            >
              末页
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

