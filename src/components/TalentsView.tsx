import React, { useMemo, useState } from 'react';
import { MONSTERS } from '../game/data/maps';
import { getRealmByIndex } from '../game/data/realms';
import {
  TAHUA_CHAIN_IDS,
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
  const [onlyOwned, setOnlyOwned] = useState(false);

  const pzModEnabled = isModEnabled(state, 'perfect_zhetian');
  const entries = state.talents?.entries ?? {};
  const visibleTalents = useMemo(() => getVisibleTalents(state), [state]);
  const aggBonuses = useMemo(() => getTalentStatBonuses(state), [state]);

  const ownedCount = visibleTalents.filter((t) => Boolean(entries[t.id]?.unlocked)).length;
  const activeCount = visibleTalents.filter(
    (t) => Boolean(entries[t.id]?.unlocked && entries[t.id]?.active)
  ).length;
  const ex3Owned = countOwnedTalentsByTier(state, 'EX+++');
  const uexOwned = countOwnedTalentsByTier(state, 'UEX');

  const filtered = visibleTalents.filter((t) => {
    if (selectedTier !== 'all' && t.tier !== selectedTier) return false;
    if (onlyOwned && !entries[t.id]?.unlocked) return false;
    return true;
  });

  const aggTags = formatBonusTags(aggBonuses);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">
            天赋神通 · 九阶无上道法
          </h1>
          <p className="text-xs text-[#A8A090] mt-1">
            品阶由低至高分为 R → SR → SSR → UR → EX → EX+ → EX++ → EX+++ → UEX。觉醒并催动后可全面增幅战力、修速与神识，亦为证道【仙帝】之必备底蕴。
          </p>
        </div>
        <div className="text-xs text-[#A8A090] font-num shrink-0 text-left sm:text-right">
          <div>
            已觉醒 <strong className="text-[#E2C896]">{ownedCount}</strong> / {visibleTalents.length} 门 ·
            催动中 <strong className="text-[#67B996]">{activeCount}</strong> 门
          </div>
          <div className="mt-0.5">
            EX+++ <strong className="text-[#FF7875]">{ex3Owned}/10</strong> · UEX{' '}
            <strong className="text-[#FFD700]">{uexOwned}/1</strong>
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
            尚未催动任何天赋神通，请先觉醒下方 R 阶起手神通以开启长生演化之路。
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

      {/* Mod Exclusive: 13-Step 他化自在大法 Evolution Chain Tracker */}
      {pzModEnabled && (
        <section
          data-testid="tahua-evolution-chain"
          className="p-4 bg-[#17151D] border border-[#FFD700]/30 rounded-xs space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-title text-base font-bold text-[#FFD700]">
                《他化自在大法》十三阶演化路径 · 独断万古底牌
              </h2>
              <p className="text-[11px] text-[#BDB5A5] mt-0.5">
                从「上苍之手(R)」起步，历经十三阶演化蜕变，最终成就唯一无上帝法「他化自在大法-独断万古版(UEX)」（全九维 +1000%）。
              </p>
            </div>
            <span className="font-num text-xs text-[#FFD700] shrink-0">
              演化进度 {TAHUA_CHAIN_IDS.filter((id) => Boolean(entries[id]?.unlocked)).length} /{' '}
              {TAHUA_CHAIN_IDS.length}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-2">
            {TAHUA_CHAIN_IDS.map((id, idx) => {
              const def = TALENTS[id];
              if (!def) return null;
              const prog = entries[id];
              const owned = Boolean(prog?.unlocked);
              const check = canUnlockTalent(state, id);
              const color = TIER_COLORS[def.tier];
              return (
                <div
                  key={id}
                  className={`p-2 rounded-xs border text-[11px] space-y-1 ${
                    owned
                      ? 'bg-[#1D2621] border-[#4C9A7A]/55'
                      : check.canUnlock
                        ? 'bg-[#242016] border-[#FFD700]/55'
                        : 'bg-[#13161D] border-[#E8E2D5]/8 opacity-75'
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
                      <span className="text-[#787266]">未达条件</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Tier Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E2D5]/10 pb-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedTier('all')}
            className={`px-3 py-1.5 text-xs rounded-xs border cursor-pointer transition-colors ${
              selectedTier === 'all'
                ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                : 'bg-[#151921] text-[#BDB5A5] border-[#E8E2D5]/10 hover:text-[#F5EFE3]'
            }`}
          >
            全部 ({visibleTalents.length})
          </button>
          {TALENT_TIER_ORDER.map((tier) => {
            const count = visibleTalents.filter((t) => t.tier === tier).length;
            const color = TIER_COLORS[tier];
            const active = selectedTier === tier;
            return (
              <button
                key={tier}
                type="button"
                data-testid={`talent-tier-${tier}`}
                onClick={() => setSelectedTier(tier)}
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

        <label className="flex items-center gap-1.5 text-xs text-[#BDB5A5] cursor-pointer">
          <input
            type="checkbox"
            checked={onlyOwned}
            onChange={(e) => setOnlyOwned(e.target.checked)}
            className="accent-[#C9A96E]"
          />
          仅显示已觉醒
        </label>
      </div>

      {/* Talents Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((talent) => {
          const prog = entries[talent.id];
          const owned = Boolean(prog?.unlocked);
          const meta = TALENT_TIER_META[talent.tier];
          const color = TIER_COLORS[talent.tier];
          const check = canUnlockTalent(state, talent.id);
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
                  <div className="text-[11px] text-[#A8A090] pt-1 border-t border-[#E8E2D5]/6">
                    {talent.obtainMode === 'boss_drop' ? (
                      <span className="text-[#E07A68]">
                        专属掉落神通：击败【{bossName ?? talent.unlockSource}】有极低概率领悟
                      </span>
                    ) : (
                      <span>获取途径：{talent.unlockSource}</span>
                    )}
                    {!check.canUnlock && check.reasons.length > 0 && talent.obtainMode !== 'boss_drop' && (
                      <div className="text-[#E07A68] mt-0.5">
                        未满足：{check.reasons.join('；')}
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
    </div>
  );
};
