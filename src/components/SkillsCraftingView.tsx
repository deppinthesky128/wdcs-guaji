import React, { useEffect, useState } from 'react';
import { ASCENSION_TIER_SPECS } from '../game/data/ascensionGearChainData';
import { ITEMS } from '../game/data/items';
import { SKILL_LIST, SKILLS } from '../game/data/skills';
import { formatCompactCn } from '../game/format';
import {
  getCraftingAvailableItemCount,
  getItemCount,
} from '../game/systems/inventorySystem';
import {
  getDisplayItem,
  getVisibleGatheringActions,
  getVisibleRecipes,
} from '../game/systems/modSystem';
import {
  getGatheringSkillBonuses,
  getMasteryBonuses,
  MAX_GATHERING_SKILL_LEVEL,
  xpForMasteryLevel,
  xpForSkillLevel,
} from '../game/systems/skillSystem';
import {
  checkGlobalSaveWriteAccess,
  checkV12GatheringAccess,
  checkV12RecipeAuthority,
  getDeterministicStateNow,
} from '../game/systems/volume12System';
import { GameState, SkillId } from '../game/types';

interface SkillsCraftingViewProps {
  mode: 'skills' | 'crafting';
  state: GameState;
  preferredSkillId?: SkillId | null;
  onStartGather: (actionId: string) => void;
  onStartCraft: (recipeId: string) => void;
  onStopActivity: () => void;
  onGoToItemSource?: (itemId: string) => void;
}

export const SkillsCraftingView: React.FC<SkillsCraftingViewProps> = ({
  mode,
  state,
  preferredSkillId,
  onStartGather,
  onStartCraft,
  onStopActivity,
  onGoToItemSource,
}) => {
  const gatherSkillIds: SkillId[] = ['mining', 'woodcutting', 'herbalism', 'hunting', 'fishing'];
  const craftSkillIds: SkillId[] = [
    'forging',
    'alchemy',
    'cooking',
    'pillRefining',
    'artifactForging',
  ];
  const combatSkillIds: SkillId[] = [
    'swordsmanship',
    'bladecraft',
    'fistcraft',
    'footwork',
    'internalQi',
    'defense',
  ];

  const [selectedGatherSkill, setSelectedGatherSkill] = useState<SkillId>(() =>
    preferredSkillId && gatherSkillIds.includes(preferredSkillId) ? preferredSkillId : 'mining'
  );
  const [selectedCraftSkill, setSelectedCraftSkill] = useState<SkillId>(() =>
    preferredSkillId && craftSkillIds.includes(preferredSkillId) ? preferredSkillId : 'forging'
  );
  const [ascensionTierFilter, setAscensionTierFilter] = useState<string>('all');

  useEffect(() => {
    if (!preferredSkillId) return;
    if (gatherSkillIds.includes(preferredSkillId)) {
      setSelectedGatherSkill(preferredSkillId);
    } else if (craftSkillIds.includes(preferredSkillId)) {
      setSelectedCraftSkill(preferredSkillId);
    }
  }, [preferredSkillId]);

  if (mode === 'skills') {
    const activeSkillDef = SKILLS[selectedGatherSkill];
    const activeSkillProg = state.skills[selectedGatherSkill];
    const isMaxGatherLvl = activeSkillProg.level >= MAX_GATHERING_SKILL_LEVEL;
    const reqXp = xpForSkillLevel(activeSkillProg.level, selectedGatherSkill);
    const xpPct = isMaxGatherLvl
      ? 100
      : Math.min(100, (activeSkillProg.xp / Math.max(1, reqXp)) * 100);
    const gBonus = getGatheringSkillBonuses(activeSkillProg.level);
    const actions = getVisibleGatheringActions(state).filter(
      (a) => a.skillId === selectedGatherSkill
    );

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">生活采集与技能精通</h1>
          <p className="text-xs text-[#A8A090] mt-1">
            采集矿石、木材、草药与食材以支撑锻造与炼药循环；生活采集技能上限已开放至 Lv.{MAX_GATHERING_SKILL_LEVEL}，等级越高产出倍率、采集速度与珍稀掉落率越强。
          </p>
        </div>

        {/* Gathering Skill Selector Tabs */}
        <div className="flex flex-wrap gap-2">
          {gatherSkillIds.map((sid) => {
            const sk = SKILLS[sid];
            const prog = state.skills[sid];
            const active = selectedGatherSkill === sid;
            return (
              <button
                key={sid}
                type="button"
                onClick={() => setSelectedGatherSkill(sid)}
                className={`px-4 py-2 text-xs rounded-xs border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                    : 'bg-[#151921] text-[#D6CEBE] border-[#E8E2D5]/10 hover:border-[#C9A96E]/50'
                }`}
              >
                {sk.name} <span className="font-num ml-1">Lv.{prog.level}/{MAX_GATHERING_SKILL_LEVEL}</span>
              </button>
            );
          })}
        </div>

        {/* Active Gathering Skill Overview & Actions */}
        <section className="p-5 bg-[#151921] border border-[#C9A96E]/20 rounded-xs space-y-5">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <h2
                data-testid="gathering-skill-level-heading"
                className="font-serif-title text-lg font-bold text-[#E2C896]"
              >
                {activeSkillDef.name} · Lv.{activeSkillProg.level} / {MAX_GATHERING_SKILL_LEVEL}
              </h2>
              <span className="font-num text-xs text-[#A8A090]">
                {isMaxGatherLvl
                  ? '已臻 Lv.999 登峰造极'
                  : `XP ${formatCompactCn(Math.floor(activeSkillProg.xp))} / ${formatCompactCn(reqXp)}`}
              </span>
            </div>
            <p className="text-xs text-[#A8A090]">{activeSkillDef.description}</p>
            <div className="flex flex-wrap gap-3 text-[11px] font-num text-[#67B996]">
              <span>等级产出加成 +{(gBonus.yieldBonusPct * 100).toFixed(1)}%</span>
              <span>等级采集提速 +{(gBonus.speedBonusPct * 100).toFixed(1)}%</span>
              <span>等级珍材掉率 +{(gBonus.rareDropBonusPct * 100).toFixed(1)}%</span>
            </div>
            <div className="h-1.5 bg-[#101319] rounded-xs overflow-hidden">
              <div
                className="h-full bg-[#C9A96E] transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${xpPct / 100})` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {actions.map((act) => {
              const unlocked = activeSkillProg.level >= act.reqLevel;
              const v12GatherAccess = checkV12GatheringAccess(state, act);
              const isTerminalReadOnly = !checkGlobalSaveWriteAccess(
                state,
                getDeterministicStateNow(state),
                '生活采集'
              ).allowed;
              const mastery = state.mastery[act.id] ?? { level: 1, xp: 0 };
              const mReq = xpForMasteryLevel(mastery.level);
              const mBonus = getMasteryBonuses(mastery.level);
              const effDur = Math.max(
                0.6,
                act.durationSec / (mBonus.speedMult * (1 + gBonus.speedBonusPct))
              );
              const isRunning =
                state.activity.type === 'gathering' && state.activity.actionId === act.id;
              const runPct =
                state.activity.type === 'gathering' && state.activity.actionId === act.id
                  ? Math.min(100, (state.activity.progressSec / effDur) * 100)
                  : 0;
              const outItem = getDisplayItem(state, act.outputItemId) ?? ITEMS[act.outputItemId];
              const owned = getItemCount(state, act.outputItemId);

              return (
                <div
                  key={act.id}
                  className={`p-4 rounded-xs border flex flex-col justify-between gap-3 ${
                    isRunning
                      ? 'bg-[#1D222B] border-[#C9A96E]'
                      : 'bg-[#191E28] border-[#E8E2D5]/8'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-bold text-[#F5EFE3]">{act.name}</span>
                      <span className="font-num text-xs text-[#A8A090]">
                        {effDur.toFixed(1)}s
                        {act.durationSec >= 60 ? ` (基础 ${act.durationSec}s)` : ''} · 需求 Lv.
                        {act.reqLevel}
                      </span>
                    </div>
                    <p className="text-xs text-[#8E8677]">{act.description}</p>
                    <div className="text-xs text-[#D6CEBE]">
                      产出：{outItem?.name} ×{act.outputQty[0]}~{act.outputQty[1]}
                      <span className="text-[#8E8677] ml-2 font-num">(仓库已有 {owned})</span>
                    </div>
                    <div className="text-[11px] text-[#67B996] font-num">
                      精通 Lv.{mastery.level} ({mastery.xp}/{mReq}) · 双倍概率{' '}
                      {Math.round(mBonus.doubleYieldChance * 100)}%
                    </div>
                  </div>

                  <div className="space-y-2">
                    {isRunning && (
                      <div className="h-1.5 bg-[#0F1218] rounded-xs overflow-hidden">
                        <div
                          className="h-full bg-[#C9A96E] transition-transform duration-100 origin-left"
                          style={{ transform: `scaleX(${runPct / 100})` }}
                        />
                      </div>
                    )}
                    {isRunning ? (
                      <button
                        type="button"
                        disabled={isTerminalReadOnly}
                        onClick={onStopActivity}
                        className="w-full py-2 text-xs font-semibold border border-[#B84A39]/50 text-[#E08A7C] hover:bg-[#B84A39]/15 disabled:opacity-50 disabled:cursor-not-allowed rounded-xs cursor-pointer"
                      >
                        {isTerminalReadOnly ? '终局只读已锁定' : '停止采集'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isTerminalReadOnly || !v12GatherAccess.ok || !unlocked}
                        title={
                          isTerminalReadOnly
                            ? '终局只读已锁定'
                            : !v12GatherAccess.ok
                              ? v12GatherAccess.reason
                              : undefined
                        }
                        onClick={() => onStartGather(act.id)}
                        className="w-full py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] disabled:cursor-not-allowed text-[#111317] rounded-xs transition-colors cursor-pointer"
                      >
                        {isTerminalReadOnly
                          ? '终局只读已锁定'
                          : !v12GatherAccess.ok
                            ? `需第十二卷权能 ${v12GatherAccess.requiredLevel ?? 'P0'} 及区域解锁`
                            : unlocked
                              ? '开始挂机采集'
                              : `需要 ${activeSkillDef.name} Lv.${act.reqLevel}`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Combat & Immortal Skills Summary */}
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
          <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">武学战斗与仙道技能总览</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              ...combatSkillIds,
              ...(state.stage === 'immortal'
                ? SKILL_LIST.filter((s) => s.stage === 'immortal').map((s) => s.id)
                : []),
            ].map((sid) => {
              const sk = SKILLS[sid];
              const prog = state.skills[sid];
              const need = xpForSkillLevel(prog.level, sid);
              return (
                <div
                  key={sid}
                  className="p-3 bg-[#191E28] border border-[#E8E2D5]/6 rounded-xs space-y-1.5"
                >
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-semibold text-[#F5EFE3]">{sk.name}</span>
                    <span className="font-num text-xs text-[#E2C896]">Lv.{prog.level}</span>
                  </div>
                  <div className="text-[11px] text-[#8E8677]">{sk.statHint}</div>
                  <div className="h-1 bg-[#0F1218] rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-[#4C9A7A] origin-left"
                      style={{ transform: `scaleX(${Math.min(1, prog.xp / Math.max(1, need))})` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // CRAFTING MODE (Forging / Alchemy / Cooking / Immortal Pill Refining & Artifact Forging)
  const craftSkillDef = SKILLS[selectedCraftSkill];
  const craftSkillProg = state.skills[selectedCraftSkill] ?? { level: 1, xp: 0 };
  const craftReqXp = xpForSkillLevel(craftSkillProg.level, selectedCraftSkill);
  const stageLocked = craftSkillDef.stage === 'immortal' && state.stage !== 'immortal';
  const allSkillRecipes = getVisibleRecipes(state).filter((r) => r.skillId === selectedCraftSkill);
  const hasAscensionRecipes =
    selectedCraftSkill === 'artifactForging' &&
    allSkillRecipes.some((r) => r.id.startsWith('forge_asc_t'));
  const recipes = !hasAscensionRecipes
    ? allSkillRecipes
    : allSkillRecipes.filter((r) => {
        if (ascensionTierFilter === 'all') return true;
        if (ascensionTierFilter === 'regular') return !r.id.startsWith('forge_asc_t');
        return r.id.startsWith(`forge_asc_t${ascensionTierFilter}_`);
      });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">
          百工坊：锻造、炼药与仙道炼制
        </h1>
        <p className="text-xs text-[#A8A090] mt-1">
          消耗采集与打怪所得材料打造神兵防具、炼制破境灵丹与回血佳肴。点击红色缺少材料可直达获取途径。
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {craftSkillIds.map((sid) => {
          const sk = SKILLS[sid];
          const prog = state.skills[sid] ?? { level: 1, xp: 0 };
          const active = selectedCraftSkill === sid;
          const lockedImmortal = sk.stage === 'immortal' && state.stage !== 'immortal';
          return (
            <button
              key={sid}
              type="button"
              onClick={() => setSelectedCraftSkill(sid)}
              className={`px-4 py-2 text-xs rounded-xs border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                  : lockedImmortal
                    ? 'bg-[#131720] text-[#8E8677] border-[#E8E2D5]/8 hover:border-[#C9A96E]/40'
                    : 'bg-[#151921] text-[#D6CEBE] border-[#E8E2D5]/10 hover:border-[#C9A96E]/50'
              }`}
            >
              {sk.name}
              {lockedImmortal ? (
                <span className="ml-1 text-[10px] opacity-80">· 仙道</span>
              ) : (
                <span className="font-num ml-1">Lv.{prog.level}</span>
              )}
            </button>
          );
        })}
      </div>

      <section className="p-5 bg-[#151921] border border-[#C9A96E]/20 rounded-xs space-y-4">
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <div>
            <h2 className="font-serif-title text-lg font-bold text-[#E2C896]">
              {craftSkillDef.name} · Lv.{craftSkillProg.level}
            </h2>
            <p className="text-xs text-[#A8A090] mt-0.5">{craftSkillDef.description}</p>
          </div>
          <span className="font-num text-xs text-[#A8A090]">
            XP {craftSkillProg.xp} / {craftReqXp}
          </span>
        </div>

        {stageLocked && (
          <div className="px-3.5 py-2.5 bg-[#1A1D26] border border-[#C9A96E]/25 rounded-xs text-xs text-[#E2C896]">
            此工坊属于修仙阶段技艺，需突破至【炼气期·一层】破武入道后方可开炉炼制（下方可提前查阅配方与所需灵材）。
          </div>
        )}

        {hasAscensionRecipes && (
          <div
            data-testid="ascension-tier-filter"
            className="flex flex-wrap items-center gap-1.5 pt-1"
          >
            <button
              type="button"
              onClick={() => setAscensionTierFilter('all')}
              className={`px-2.5 py-1 text-[11px] rounded-xs border transition-colors cursor-pointer ${
                ascensionTierFilter === 'all'
                  ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                  : 'bg-[#191E28] text-[#D6CEBE] border-[#E8E2D5]/10 hover:border-[#C9A96E]/50'
              }`}
            >
              全部配方
            </button>
            <button
              type="button"
              onClick={() => setAscensionTierFilter('regular')}
              className={`px-2.5 py-1 text-[11px] rounded-xs border transition-colors cursor-pointer ${
                ascensionTierFilter === 'regular'
                  ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                  : 'bg-[#191E28] text-[#D6CEBE] border-[#E8E2D5]/10 hover:border-[#C9A96E]/50'
              }`}
            >
              常规法宝
            </button>
            {ASCENSION_TIER_SPECS.map((tier) => {
              const key = String(tier.tierIdx);
              const active = ascensionTierFilter === key;
              return (
                <button
                  key={tier.tierKey}
                  type="button"
                  onClick={() => setAscensionTierFilter(key)}
                  className={`px-2.5 py-1 text-[11px] rounded-xs border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                      : 'bg-[#191E28] text-[#D6CEBE] border-[#E8E2D5]/10 hover:border-[#C9A96E]/50'
                  }`}
                >
                  {tier.tierKey} {tier.realmName}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {recipes.map((rec) => {
            const levelOk = craftSkillProg.level >= rec.reqLevel;
            const v12RecipeAuth = checkV12RecipeAuthority(state, rec);
            const isTerminalReadOnly = !checkGlobalSaveWriteAccess(
              state,
              getDeterministicStateNow(state),
              '炼制生产'
            ).allowed;
            const matsOk = rec.ingredients.every(
              (ing) => getCraftingAvailableItemCount(state, ing.itemId).total >= ing.count
            );
            const willConsumeEquipped = rec.ingredients.some((ing) => {
              const avail = getCraftingAvailableItemCount(state, ing.itemId);
              return avail.equipped > 0 && avail.inBag < ing.count && avail.total >= ing.count;
            });
            const mastery = state.mastery[rec.id] ?? { level: 1, xp: 0 };
            const mBonus = getMasteryBonuses(mastery.level);
            const effDur = Math.max(0.8, rec.durationSec / mBonus.speedMult);
            const isRunning =
              state.activity.type === 'crafting' && state.activity.recipeId === rec.id;
            const runPct =
              state.activity.type === 'crafting' && state.activity.recipeId === rec.id
                ? Math.min(100, (state.activity.progressSec / effDur) * 100)
                : 0;

            return (
              <div
                key={rec.id}
                className={`p-4 rounded-xs border flex flex-col justify-between gap-3 ${
                  isRunning
                    ? 'bg-[#1D222B] border-[#C9A96E]'
                    : 'bg-[#191E28] border-[#E8E2D5]/8'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-[#F5EFE3]">
                      {rec.name} ×{rec.outputQty}
                    </span>
                    <span className="font-num text-xs text-[#A8A090]">
                      {rec.categoryLabel} · Lv.{rec.reqLevel}
                      {rec.requiredV12Authority ? ` · 权能 ${rec.requiredV12Authority}` : ''}
                    </span>
                  </div>
                  <p className="text-xs text-[#8E8677]">{rec.description}</p>

                  <div className="pt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    {rec.ingredients.map((ing) => {
                      const avail = getCraftingAvailableItemCount(state, ing.itemId);
                      const have = avail.total;
                      const ok = have >= ing.count;
                      const equippedTag = avail.equipped > 0 ? '（含已穿戴）' : '';
                      const ingItem = getDisplayItem(state, ing.itemId) ?? ITEMS[ing.itemId];
                      if (!ok && onGoToItemSource) {
                        return (
                          <button
                            key={ing.itemId}
                            type="button"
                            onClick={() => onGoToItemSource(ing.itemId)}
                            title={`点击前往获取 · ${ingItem?.sourceHint ?? ''}`}
                            className="font-num text-[#E07A68] hover:text-[#F2A090] underline decoration-[#E07A68]/50 underline-offset-2 cursor-pointer"
                          >
                            {ingItem?.name ?? ing.itemId} {have}/{ing.count}
                            {equippedTag}
                          </button>
                        );
                      }
                      return (
                        <span
                          key={ing.itemId}
                          title={ingItem?.sourceHint}
                          className={`font-num ${ok ? 'text-[#67B996]' : 'text-[#E07A68]'}`}
                        >
                          {ingItem?.name ?? ing.itemId} {have}/{ing.count}
                          {equippedTag}
                        </span>
                      );
                    })}
                  </div>

                  {willConsumeEquipped && (
                    <div className="px-2 py-1 rounded-xs bg-[#262118] border border-[#C9A96E]/35 text-[11px] text-[#E2C896]">
                      消耗已穿戴装备并自动替换
                    </div>
                  )}

                  <div className="text-[11px] text-[#A8A090] font-num">
                    精通 Lv.{mastery.level} · 省料 {Math.round(mBonus.preserveResourceChance * 100)}%
                    {(rec.skillId === 'forging' || rec.skillId === 'artifactForging') &&
                      ` · 品质跃升 ${Math.round(mBonus.rarityUpgradeChance * 100)}%`}
                  </div>
                </div>

                <div className="space-y-2">
                  {isRunning && (
                    <div className="h-1.5 bg-[#0F1218] rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-[#C9A96E] transition-transform duration-100 origin-left"
                        style={{ transform: `scaleX(${runPct / 100})` }}
                      />
                    </div>
                  )}
                  {isRunning ? (
                    <button
                      type="button"
                      disabled={isTerminalReadOnly}
                      onClick={onStopActivity}
                      className="w-full py-2 text-xs font-semibold border border-[#B84A39]/50 text-[#E08A7C] hover:bg-[#B84A39]/15 disabled:opacity-50 disabled:cursor-not-allowed rounded-xs cursor-pointer"
                    >
                      {isTerminalReadOnly ? '终局只读已锁定' : '停止制作'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isTerminalReadOnly || stageLocked || !v12RecipeAuth.ok || !levelOk || !matsOk}
                      title={
                        isTerminalReadOnly
                          ? '终局只读已锁定'
                          : !v12RecipeAuth.ok
                            ? v12RecipeAuth.reason
                            : undefined
                      }
                      onClick={() => onStartCraft(rec.id)}
                      className="w-full py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] disabled:cursor-not-allowed text-[#111317] rounded-xs transition-colors cursor-pointer"
                    >
                      {isTerminalReadOnly
                        ? '终局只读已锁定'
                        : stageLocked
                          ? '破武入道后解锁'
                          : !v12RecipeAuth.ok
                            ? `需第十二卷权能 ${v12RecipeAuth.requiredLevel}`
                            : !levelOk
                              ? `需 ${craftSkillDef.name} Lv.${rec.reqLevel}`
                              : !matsOk
                                ? '材料不足'
                                : willConsumeEquipped
                                  ? '原地进阶并自动换装'
                                  : '开始连续制作'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
