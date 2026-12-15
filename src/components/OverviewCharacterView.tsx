import React, { useState } from 'react';
import { ELEMENT_LABELS, ELEMENTS } from '../game/data/realms';
import { TitleStatBonus } from '../game/data/titlesData';
import { formatCompactCn } from '../game/format';
import { getDisplayMap, getDisplayRealm, getVisibleQuests } from '../game/systems/modSystem';
import { getEffectiveRealmDisplay } from '../game/systems/v12ScalingSystem';
import {
  getAttributeAllocateIncrements,
  MAX_SINGLE_BASE_ATTRIBUTE,
} from '../game/systems/realmSystem';
import { xpForPlayerLevel } from '../game/systems/skillSystem';
import { computeTitleStatBonuses, getTitleLibraryEntries } from '../game/systems/titlesSystem';
import { BaseAttributes, DerivedStats, GameState } from '../game/types';

interface OverviewCharacterViewProps {
  state: GameState;
  stats: DerivedStats;
  onAllocateAttr: (attr: keyof BaseAttributes, amount: number) => void;
  onNavigate: (tab: string) => void;
  onStartCultivate: () => void;
  onClaimQuest: (questId: string) => void;
  onGoToQuest: (questId: string) => void;
  onEquipTitle?: (titleName: string | null) => void;
}

const ATTR_META: {
  key: keyof BaseAttributes;
  name: string;
  desc: string;
  immortalNote: string;
}[] = [
  {
    key: 'strength',
    name: '力量',
    desc: '每点 +2.4 攻击力',
    immortalNote: '修仙期增强近战法宝与肉身杀伐',
  },
  {
    key: 'constitution',
    name: '体魄',
    desc: '每点 +14 气血、+1.45 防御',
    immortalNote: '修仙期决定肉身渡劫承压强度',
  },
  {
    key: 'agility',
    name: '身法',
    desc: '提升闪避率、命中与攻击速度',
    immortalNote: '修仙期决定斗法先手与遁速',
  },
  {
    key: 'boneRoot',
    name: '根骨',
    desc: '提升内力上限与境界修炼速度',
    immortalNote: '修仙期直接放大灵气吸收效率',
  },
  {
    key: 'comprehension',
    name: '悟性',
    desc: '提升全技能经验与暴击率',
    immortalNote: '修仙期影响神识强度与功法领悟',
  },
];

export const OverviewCharacterView: React.FC<OverviewCharacterViewProps> = ({
  state,
  stats,
  onAllocateAttr,
  onNavigate,
  onStartCultivate,
  onClaimQuest,
  onGoToQuest,
  onEquipTitle,
}) => {
  const [showUnownedTitles, setShowUnownedTitles] = useState(false);
  const realm = getDisplayRealm(state, state.realmIndex);
  const realmDisplay = getEffectiveRealmDisplay(state);
  const nextXp = xpForPlayerLevel(state.level);
  const xpPct = Math.min(100, (state.xp / Math.max(1, nextXp)) * 100);
  const currentMap = getDisplayMap(state, state.currentMapId);
  const titleSummary = computeTitleStatBonuses(state);
  const titleEntries = getTitleLibraryEntries(state);
  const displayedTitles = showUnownedTitles
    ? titleEntries
    : titleEntries.filter((e) => e.owned);

  const activeMainQuests = getVisibleQuests(state)
    .filter(
      (q) => state.quests[q.id]?.status === 'active' || state.quests[q.id]?.status === 'completed'
    )
    .slice(0, 2);

  return (
    <div className="space-y-6">
      {/* Hero Overview Header */}
      <section className="p-5 bg-[#151921] border border-[#C9A96E]/20 rounded-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#A8A090] tracking-wide">
              <span>{state.stage === 'immortal' ? '五行修仙阶段' : '凡人武侠阶段'}</span>
              <span aria-hidden="true"> · </span>
              <span>所在位置：{currentMap?.name ?? '青溪新手村'}</span>
            </div>
            <h1 className="font-serif-title text-2xl sm:text-3xl font-bold text-[#F5EFE3] mt-1 flex flex-wrap items-baseline gap-2.5">
              <span>{state.playerName}</span>
              <span className="text-base font-normal text-[#C9A96E]" data-testid="overview-effective-realm">
                {realmDisplay.fullName}
              </span>
              {stats.v12Breakdown?.active && (
                <span
                  data-testid="overview-v12-mpanel-badge"
                  className="text-xs font-num px-2 py-0.5 bg-[#C9A96E]/15 border border-[#C9A96E]/40 text-[#E2C896] rounded-xs"
                >
                  高原战力 ×{stats.v12Breakdown.v12Multiplier.toFixed(2)}（境{stats.v12Breakdown.mRealm.toFixed(1)} · 兵{stats.v12Breakdown.mGear.toFixed(1)} · 系{stats.v12Breakdown.mSys.toFixed(2)}）
                </span>
              )}
              {titleSummary.activeTitle && (
                <span
                  data-testid="overview-active-title-badge"
                  className="text-xs font-medium px-2 py-0.5 bg-[#4C9A7A]/18 border border-[#4C9A7A]/45 text-[#7EC8A7] rounded-xs"
                >
                  称号 · {titleSummary.activeTitle}
                </span>
              )}
            </h1>
            <p className="text-xs text-[#A8A090] mt-1.5 max-w-2xl leading-relaxed">
              {realm.description}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('combat')}
              className="px-4 py-2 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold text-xs rounded-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              前往挂机历练
            </button>
            <button
              type="button"
              onClick={onStartCultivate}
              className="px-4 py-2 border border-[#4C9A7A]/50 text-[#7EC8A7] hover:bg-[#4C9A7A]/15 text-xs rounded-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              立即打坐修炼
            </button>
          </div>
        </div>

        {/* Character XP Bar */}
        <div className="pt-2 border-t border-[#E8E2D5]/8">
          <div className="flex justify-between text-xs mb-1">
            <span className="text-[#A8A090]">
              角色等级 <strong className="font-num text-[#F5EFE3]">Lv.{state.level}</strong>
            </span>
            <span className="font-num text-[#A8A090]">
              EXP {state.xp.toLocaleString()} / {nextXp.toLocaleString()}
            </span>
          </div>
          <div className="h-1.5 bg-[#1F242E] rounded-xs overflow-hidden">
            <div
              className="h-full bg-[#C9A96E] transition-transform duration-200 origin-left"
              style={{ transform: `scaleX(${xpPct / 100})` }}
            />
          </div>
        </div>
      </section>

      {/* Active Quest Guidance Strip */}
      {activeMainQuests.length > 0 && (
        <section className="p-4 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-title text-sm font-bold text-[#E2C896]">当前江湖指引</h2>
            <button
              type="button"
              onClick={() => onNavigate('quests')}
              className="text-xs text-[#C9A96E] hover:underline cursor-pointer"
            >
              查看全部任务
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {activeMainQuests.map((q) => {
              const st = state.quests[q.id];
              const isDone = st.status === 'completed';
              return (
                <div
                  key={q.id}
                  className="p-3 bg-[#1A1F29] border border-[#E8E2D5]/6 rounded-xs flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F5EFE3]">{q.title}</span>
                      {isDone ? (
                        <button
                          type="button"
                          onClick={() => onClaimQuest(q.id)}
                          className="px-2.5 py-1 bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
                        >
                          立即领奖
                        </button>
                      ) : (
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="text-[11px] font-medium text-[#E2C896]">追踪进行中</span>
                          <button
                            type="button"
                            onClick={() => onGoToQuest(q.id)}
                            aria-label={`前往：${q.title}`}
                            className="px-2.5 py-0.5 bg-[#1D2430] hover:bg-[#C9A96E] text-[#E2C896] hover:text-[#111317] border border-[#C9A96E]/50 text-[11px] font-semibold rounded-xs transition-colors cursor-pointer whitespace-nowrap"
                          >
                            前往
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-[#A8A090] mt-1">{q.description}</p>
                  </div>
                  <div className="text-xs text-[#D6CEBE] flex flex-wrap gap-x-3 gap-y-1">
                    {q.objectives.map((o, idx) => (
                      <span key={o.targetId} className="font-num">
                        {o.targetName}: {st.progress[idx]}/{o.required}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Two-column Attributes & Derived Combat Metrics */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        {/* Base Attributes Allocation */}
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">先天基础属性</h2>
            <span className="text-xs text-[#E2C896] whitespace-nowrap">
              可用属性点：
              <strong className="font-num text-sm">
                {Math.max(0, Math.floor(state.unspentAttrPoints || 0)).toLocaleString()}
              </strong>
            </span>
          </div>

          <div className="divide-y divide-[#E8E2D5]/6">
            {ATTR_META.map((a) => {
              const baseVal = state.baseAttributes[a.key];
              const totalVal = stats.attributes[a.key];
              const extra = totalVal - baseVal;
              const isCapped = baseVal >= MAX_SINGLE_BASE_ATTRIBUTE;
              const increments = getAttributeAllocateIncrements(state.unspentAttrPoints);
              return (
                <div
                  key={a.key}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-semibold text-[#F5EFE3]">{a.name}</span>
                      <span className="font-num text-sm text-[#E2C896]">
                        {totalVal.toLocaleString()}
                      </span>
                      {extra > 0 && (
                        <span className="font-num text-xs text-[#67B996]">
                          (基础 {baseVal.toLocaleString()} +{extra.toLocaleString()})
                        </span>
                      )}
                      {isCapped && (
                        <span className="text-[11px] font-medium text-[#E07A68]">已达上限</span>
                      )}
                    </div>
                    <div className="text-xs text-[#8E8677] mt-0.5">
                      {a.desc} · {a.immortalNote}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                    {increments.map((step) => {
                      const canSpend = !isCapped && state.unspentAttrPoints >= step;
                      return (
                        <button
                          key={step}
                          type="button"
                          disabled={!canSpend}
                          onClick={() => onAllocateAttr(a.key, step)}
                          aria-label={`增加${step}点${a.name}`}
                          className="px-2.5 py-1.5 text-xs font-num bg-[#1E232D] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-35 disabled:hover:bg-[#1E232D] disabled:hover:text-[#A8A090] text-[#E2C896] border border-[#C9A96E]/30 rounded-xs transition-colors cursor-pointer whitespace-nowrap"
                        >
                          +{step}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Derived Combat & Cultivation Stats */}
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-4">
          <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">战斗与修炼面板</h2>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <StatRow label="攻击力 ATK" value={formatCompactCn(stats.atk)} accent="text-[#E2C896]" />
            <StatRow label="防御力 DEF" value={formatCompactCn(stats.def)} />
            <StatRow label="气血上限 HP" value={formatCompactCn(stats.maxHp)} accent="text-[#E07A68]" />
            <StatRow
              label={state.stage === 'immortal' ? '灵力上限' : '内力上限'}
              value={formatCompactCn(stats.maxQi)}
              accent="text-[#67B996]"
            />
            <StatRow label="暴击率" value={`${(stats.critRate * 100).toFixed(1)}%`} />
            <StatRow label="暴击伤害" value={`${Math.round(stats.critDmg * 100)}%`} />
            <StatRow label="命中率" value={`${(stats.hitRate * 100).toFixed(1)}%`} />
            <StatRow label="闪避率" value={`${(stats.dodgeRate * 100).toFixed(1)}%`} />
            <StatRow label="攻击速度" value={`${stats.attackSpeed.toFixed(2)} 次/秒`} />
            <StatRow label="基础修炼速率" value={`${formatCompactCn(stats.cultivationRate)} /秒`} accent="text-[#67B996]" />
            <StatRow label="技能经验倍率" value={`×${stats.skillXpMult.toFixed(2)}`} />
            <StatRow
              label="神识强度"
              value={state.stage === 'immortal' ? formatCompactCn(stats.spiritSense) : '破武入道解锁'}
            />
          </div>

          {/* Five Elements Affinity Summary */}
          <div className="pt-3 border-t border-[#E8E2D5]/8">
            <div className="text-xs text-[#A8A090] mb-2">五行伤害与抗性</div>
            <div className="grid grid-cols-5 gap-2 text-center">
              {ELEMENTS.map((el) => (
                <div key={el} className="py-2 px-1 bg-[#1A1F29] rounded-xs border border-[#E8E2D5]/6">
                  <div className="text-xs font-semibold" style={{ color: ELEMENT_LABELS[el].color }}>
                    {ELEMENT_LABELS[el].name}
                  </div>
                  <div className="font-num text-xs text-[#F5EFE3] mt-0.5">
                    +{stats.elementDmg[el]}
                  </div>
                  <div className="font-num text-[10px] text-[#8E8677]">
                    抗 {Math.round(stats.elementRes[el] * 100)}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Title Selection & Collection Library */}
      <section
        data-testid="title-library-section"
        className="p-5 bg-[#151921] border border-[#C9A96E]/20 rounded-xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
              称号图鉴与佩戴系统
            </h2>
            <p className="text-xs text-[#A8A090] mt-0.5">
              已获称号自动入库：佩戴激活完整<strong className="text-[#E2C896]">佩戴属性</strong>；所有已入库称号均直接向人物面板提供<strong className="text-[#7EC8A7]">额外属性（佩戴属性的 1/4）</strong>。
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-num text-[#BDB5A5]">
              已收录 {titleSummary.ownedTitles.length} / {titleEntries.length}
            </span>
            {titleSummary.activeTitle && onEquipTitle && (
              <button
                type="button"
                data-testid="title-unequip-btn"
                onClick={() => onEquipTitle(null)}
                className="px-2.5 py-1 text-xs border border-[#E8E2D5]/20 text-[#D6CEBE] hover:border-[#C9A96E]/50 rounded-xs cursor-pointer"
              >
                卸下当前称号
              </button>
            )}
            <button
              type="button"
              data-testid="title-toggle-unowned-btn"
              onClick={() => setShowUnownedTitles((v) => !v)}
              className="px-2.5 py-1 text-xs bg-[#1E232D] hover:bg-[#272D39] text-[#E2C896] border border-[#C9A96E]/30 rounded-xs cursor-pointer"
            >
              {showUnownedTitles ? '仅看已拥有' : '查看全部图鉴'}
            </button>
          </div>
        </div>

        {/* Combined Active + Passive Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-[#1A1F29] border border-[#E8E2D5]/8 rounded-xs space-y-1">
            <div className="text-[#E2C896] font-semibold">
              当前佩戴：{titleSummary.activeTitle ?? '未佩戴称号'}
            </div>
            <div className="text-[#BDB5A5] font-num">
              佩戴属性：{formatTitleBonusText(titleSummary.equipped) || '无'}
            </div>
          </div>
          <div className="p-3 bg-[#1A1F29] border border-[#4C9A7A]/25 rounded-xs space-y-1">
            <div className="text-[#7EC8A7] font-semibold">
              图鉴额外属性汇总（已入库 {titleSummary.ownedTitles.length} 枚 · 每枚 1/4 直接生效）
            </div>
            <div className="text-[#BDB5A5] font-num">
              额外属性：{formatTitleBonusText(titleSummary.passive) || '尚未收录称号'}
            </div>
          </div>
        </div>

        {displayedTitles.length === 0 ? (
          <div className="py-5 text-center text-xs text-[#8E8677] border border-dashed border-[#E8E2D5]/12 rounded-xs">
            当前尚未获得任何称号。通过历练鲲鹏传承、虚神界试炼、三千道州与诸卷奇遇获得称号后将自动入库，可点击右上角「查看全部图鉴」预览。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {displayedTitles.map(({ def, passiveBonuses, owned, equipped }) => (
              <div
                key={def.name}
                data-testid={`title-card-${def.name}`}
                className={`p-3.5 rounded-xs border flex flex-col justify-between gap-2.5 ${
                  equipped
                    ? 'bg-[#1D2422] border-[#4C9A7A]/60'
                    : owned
                      ? 'bg-[#1A1F29] border-[#C9A96E]/30'
                      : 'bg-[#13161D] border-[#E8E2D5]/6 opacity-65'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-[#F5EFE3]">{def.name}</span>
                    <span className="text-[11px] text-[#8E8677] shrink-0">{def.source}</span>
                  </div>
                  <p className="text-[11px] text-[#9A9386] leading-relaxed">{def.description}</p>
                  <div className="text-[11px] font-num text-[#E2C896] pt-1">
                    佩戴属性：{formatTitleBonusText(def.equippedBonuses) || '无（零属性纪念称号）'}
                  </div>
                  <div className="text-[11px] font-num text-[#7EC8A7]">
                    额外属性 (1/4)：{formatTitleBonusText(passiveBonuses) || '无（零属性纪念称号）'}
                  </div>
                </div>
                {onEquipTitle && (
                  <button
                    type="button"
                    disabled={!owned}
                    onClick={() => onEquipTitle(equipped ? null : def.name)}
                    className={`w-full py-1.5 text-xs font-semibold rounded-xs transition-colors cursor-pointer disabled:bg-[#232833] disabled:text-[#6E685D] disabled:cursor-not-allowed ${
                      equipped
                        ? 'bg-[#4C9A7A] text-[#0D1114]'
                        : owned
                          ? 'bg-[#232936] hover:bg-[#C9A96E] hover:text-[#111317] text-[#E2C896]'
                          : ''
                    }`}
                  >
                    {equipped ? '已佩戴（点击卸下）' : owned ? '佩戴此称号' : '未获得'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

function formatTitleBonusText(b: TitleStatBonus): string {
  const parts: string[] = [];
  if (b.atkPct) parts.push(`攻击 +${(b.atkPct * 100).toFixed(2).replace(/\.?0+$/, '')}%`);
  if (b.defPct) parts.push(`防御 +${(b.defPct * 100).toFixed(2).replace(/\.?0+$/, '')}%`);
  if (b.maxHpPct) parts.push(`气血 +${(b.maxHpPct * 100).toFixed(2).replace(/\.?0+$/, '')}%`);
  if (b.maxQiPct) parts.push(`灵力 +${(b.maxQiPct * 100).toFixed(2).replace(/\.?0+$/, '')}%`);
  if (b.critRate) parts.push(`暴击 +${(b.critRate * 100).toFixed(2).replace(/\.?0+$/, '')}%`);
  if (b.critDmg) parts.push(`暴伤 +${(b.critDmg * 100).toFixed(2).replace(/\.?0+$/, '')}%`);
  if (b.dodgeRate) parts.push(`闪避 +${(b.dodgeRate * 100).toFixed(2).replace(/\.?0+$/, '')}%`);
  if (b.cultivationRatePct) {
    parts.push(`修炼 +${(b.cultivationRatePct * 100).toFixed(2).replace(/\.?0+$/, '')}%`);
  }
  return parts.join(' · ');
}

const StatRow: React.FC<{ label: string; value: string; accent?: string }> = ({
  label,
  value,
  accent,
}) => (
  <div className="flex items-center justify-between py-1.5 border-b border-[#E8E2D5]/6">
    <span className="text-xs text-[#A8A090]">{label}</span>
    <span className={`font-num text-sm font-semibold ${accent ?? 'text-[#F5EFE3]'}`}>{value}</span>
  </div>
);
