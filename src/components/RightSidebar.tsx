import React from 'react';
import { CRAFTING_RECIPES, GATHERING_ACTIONS, SKILLS } from '../game/data/skills';
import { formatCompactCn } from '../game/format';
import { GAME_SPEED_OPTIONS } from '../game/systems/engine';
import { getDisplayMap, getDisplayMonster } from '../game/systems/modSystem';
import { getMasteryBonuses } from '../game/systems/skillSystem';
import { VOLUME12_DAO_TRACE_MAX } from '../game/data/volume12WorldData';
import { getEffectiveRealmDisplay } from '../game/systems/v12ScalingSystem';
import { isV12Map, normalizeV12DaoTraceInsight } from '../game/systems/volume12System';
import { DerivedStats, GameSpeed, GameState } from '../game/types';

interface RightSidebarProps {
  state: GameState;
  stats: DerivedStats;
  onStopActivity: () => void;
  onQuickRest: () => void;
  onNavigate: (tab: string) => void;
  onChangeSpeed: (speed: GameSpeed) => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  state,
  stats,
  onStopActivity,
  onQuickRest,
  onNavigate,
  onChangeSpeed,
}) => {
  const currentSpeed: GameSpeed = state.settings.gameSpeed ?? 1;
  const realmDisplay = getEffectiveRealmDisplay(state);
  const hpPct = Math.max(0, Math.min(100, (state.currentHp / Math.max(1, stats.maxHp)) * 100));
  const qiPct = Math.max(0, Math.min(100, (state.currentQi / Math.max(1, stats.maxQi)) * 100));

  let activityTitle = '静立休整';
  let activityDetail = '当前无挂机活动，可前往地图历练或采集修炼';
  let activityProgressPct: number | null = null;

  const activity = state.activity;
  if (activity.type === 'combat') {
    const mob = getDisplayMonster(state, state.combat.activeMonsterId ?? activity.monsterId);
    const map = getDisplayMap(state, activity.mapId);
    activityTitle = `自动战斗 · ${map?.name ?? ''}`;
    activityDetail = mob
      ? `激战 ${mob.name}（HP ${formatCompactCn(Math.round(state.combat.monsterHp))}/${formatCompactCn(mob.hp)}）`
      : '搜寻敌人中...';
    if (mob) {
      activityProgressPct = Math.max(
        0,
        Math.min(100, (state.combat.monsterHp / Math.max(1, mob.hp)) * 100)
      );
    }
  } else if (activity.type === 'gathering') {
    const act = GATHERING_ACTIONS.find((a) => a.id === activity.actionId);
    if (act) {
      const mBonus = getMasteryBonuses(state.mastery[act.id]?.level ?? 1);
      const dur = Math.max(0.8, act.durationSec / mBonus.speedMult);
      activityTitle = `${SKILLS[act.skillId].name}挂机`;
      activityDetail = act.name;
      activityProgressPct = Math.min(100, (activity.progressSec / dur) * 100);
    }
  } else if (activity.type === 'crafting') {
    const rec = CRAFTING_RECIPES.find((r) => r.id === activity.recipeId);
    if (rec) {
      const mBonus = getMasteryBonuses(state.mastery[rec.id]?.level ?? 1);
      const dur = Math.max(0.8, rec.durationSec / mBonus.speedMult);
      activityTitle = `${SKILLS[rec.skillId].name}工坊`;
      activityDetail = `制作：${rec.name}`;
      activityProgressPct = Math.min(100, (activity.progressSec / dur) * 100);
    }
  } else if (activity.type === 'cultivating') {
    if (activity.mode === 'qiBreathingTrain') {
      activityTitle = '仙道专修 · 灵气吐纳';
      activityDetail = `Lv.${state.skills.qiBreathing?.level ?? 1}/99 · 240h满级沉淀`;
    } else if (activity.mode === 'fiveElementsTrain') {
      activityTitle = '仙道专修 · 五行修炼';
      activityDetail = `Lv.${state.skills.fiveElements?.level ?? 1}/99 · 240h满级沉淀`;
    } else {
      activityTitle = state.stage === 'immortal' ? '灵气吐纳闭关' : '内功打坐修炼';
      activityDetail = `修为增速 +${formatCompactCn(stats.cultivationRate * 1.35 * currentSpeed)} / 秒${
        currentSpeed > 1 ? `（${currentSpeed}X）` : ''
      }`;
    }
  }

  return (
    <aside className="flex flex-col h-full bg-[#11141A] border-l border-[#C9A96E]/15 overflow-hidden">
      {/* Character Summary Block */}
      <div className="p-4 border-b border-[#E8E2D5]/8 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
              {state.playerName}
            </h2>
            <div className="text-xs text-[#A8A090] mt-0.5">
              <span data-testid="sidebar-effective-realm">{realmDisplay.fullName}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-num">Lv.{state.level}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-[#8E8677]">综合战力</div>
            <div className="font-num text-base font-semibold text-[#E2C896]">
              {formatCompactCn(stats.combatPower)}
            </div>
          </div>
        </div>

        {/* HP & Qi Bars */}
        <div className="space-y-2">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#C87E72]">气血 HP</span>
              <span className="font-num text-[#ECE6D9]">
                {formatCompactCn(Math.round(state.currentHp))} / {formatCompactCn(stats.maxHp)}
              </span>
            </div>
            <div className="h-2 w-full bg-[#1E222B] overflow-hidden rounded-xs">
              <div
                className="h-full bg-[#B84A39] transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${hpPct / 100})` }}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-[#67B996]">
                {state.stage === 'immortal' ? '灵力 Qi' : '内力 Qi'}
              </span>
              <span className="font-num text-[#ECE6D9]">
                {formatCompactCn(Math.round(state.currentQi))} / {formatCompactCn(stats.maxQi)}
              </span>
            </div>
            <div className="h-2 w-full bg-[#1E222B] overflow-hidden rounded-xs">
              <div
                className="h-full bg-[#4C9A7A] transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${qiPct / 100})` }}
              />
            </div>
          </div>
        </div>

        {/* Currencies */}
        <div className="flex items-center justify-between pt-1 text-xs border-t border-[#E8E2D5]/6">
          <div>
            <span className="text-[#8E8677]">铜钱 </span>
            <span className="font-num text-[#E2C896] font-semibold">
              {formatCompactCn(state.copper)}
            </span>
          </div>
          {state.stage === 'immortal' || state.spiritRoot.spiritStones > 0 ? (
            <div>
              <span className="text-[#8E8677]">灵石 </span>
              <span className="font-num text-[#67B996] font-semibold">
                {formatCompactCn(state.spiritRoot.spiritStones)}
              </span>
            </div>
          ) : (
            <div>
              <span className="text-[#8E8677]">修为 </span>
              <span className="font-num text-[#67B996] font-semibold">
                {formatCompactCn(Math.floor(state.cultivationXp))}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Current Active Idle State & Speed Control */}
      <div className="p-4 border-b border-[#E8E2D5]/8 space-y-2.5 bg-[#141820]">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E8E2D5]/6">
          <span className="text-[11px] text-[#8E8677] tracking-wider whitespace-nowrap">
            游戏倍速
          </span>
          <div role="group" aria-label="游戏倍速" className="grid grid-cols-4 gap-1">
            {GAME_SPEED_OPTIONS.map((spd) => {
              const active = currentSpeed === spd;
              return (
                <button
                  key={spd}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeSpeed(spd)}
                  className={`font-num px-2 py-0.5 text-[11px] rounded-xs border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                      : 'bg-[#101319] text-[#A8A090] border-[#E8E2D5]/12 hover:text-[#F5EFE3] hover:border-[#C9A96E]/40'
                  }`}
                >
                  {spd}X
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#C9A96E]">{activityTitle}</span>
          <div className="flex items-center gap-2">
            {state.activity.type !== 'idle' ? (
              <button
                type="button"
                onClick={onStopActivity}
                className="px-2 py-0.5 text-[11px] border border-[#B84A39]/40 text-[#E08A7C] hover:bg-[#B84A39]/15 rounded-xs cursor-pointer whitespace-nowrap"
              >
                停止
              </button>
            ) : (
              <button
                type="button"
                onClick={onQuickRest}
                className="px-2 py-0.5 text-[11px] border border-[#4C9A7A]/40 text-[#7EC8A7] hover:bg-[#4C9A7A]/15 rounded-xs cursor-pointer whitespace-nowrap"
              >
                调息回血
              </button>
            )}
          </div>
        </div>

        <div className="text-xs text-[#D6CEBE] truncate">{activityDetail}</div>

        {activityProgressPct !== null && (
          <div className="h-1.5 w-full bg-[#1F242E] overflow-hidden rounded-xs">
            <div
              className={`h-full transition-transform duration-150 origin-left ${
                state.activity.type === 'combat' ? 'bg-[#C95C4B]' : 'bg-[#C9A96E]'
              }`}
              style={{ transform: `scaleX(${activityProgressPct / 100})` }}
            />
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] text-[#8E8677] pt-1">
          <span>
            本次击杀 <strong className="font-num text-[#D6CEBE]">{state.combat.sessionKills}</strong>
          </span>
          <span>
            本次铜钱 <strong className="font-num text-[#E2C896]">{state.combat.sessionCopper}</strong>
          </span>
          <button
            type="button"
            onClick={() => onNavigate('combat')}
            className="text-[#C9A96E] hover:underline cursor-pointer"
          >
            战况
          </button>
        </div>
      </div>

      {isV12Map(state.currentMapId) && state.volume12?.enteredAt && (
        <div
          data-testid="right-sidebar-v12-status"
          className="px-4 py-2 border-b border-[#E8E2D5]/8 bg-[#181C24]/90 flex items-center justify-between gap-2 text-[11px]"
        >
          <span className="text-[#C8BEE8] truncate">
            V12 侵蚀{' '}
            <strong className="font-num text-[#E8E2D5]">
              {state.volume12.v12Corruption.toFixed(1)}/100
            </strong>{' '}
            · 道痕{' '}
            <strong className="font-num text-[#E2C896]">
              {normalizeV12DaoTraceInsight(state.volume12.daoTraceInsight)}/{VOLUME12_DAO_TRACE_MAX}
            </strong>
          </span>
          <button
            type="button"
            onClick={() => onNavigate('volume12')}
            className="text-[#C9A96E] hover:underline shrink-0 cursor-pointer"
          >
            高原终端
          </button>
        </div>
      )}

      {/* Live Chronicle / Combat Log */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-4 py-2.5 border-b border-[#E8E2D5]/8 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#A8A090] tracking-wider">江湖战报与日志</h3>
          <span className="font-num text-[11px] text-[#706A5F]">{state.logs.length} 条</span>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs leading-relaxed">
          {state.logs.length === 0 ? (
            <p className="text-[#706A5F] py-4 text-center">尚无江湖记录。</p>
          ) : (
            state.logs.map((log) => {
              const colorClass =
                log.highlight === 'gold'
                  ? 'text-[#E2C896]'
                  : log.highlight === 'jade'
                    ? 'text-[#7EC8A7]'
                    : log.highlight === 'cinnabar'
                      ? 'text-[#E07A68]'
                      : log.highlight === 'rare'
                        ? 'text-[#D3A6D8]'
                        : 'text-[#BDB5A5]';

              const t = new Date(log.timestamp);
              const timeStr = `${String(t.getHours()).padStart(2, '0')}:${String(
                t.getMinutes()
              ).padStart(2, '0')}:${String(t.getSeconds()).padStart(2, '0')}`;

              return (
                <div
                  key={log.id}
                  className="pb-1.5 border-b border-[#E8E2D5]/5 last:border-none"
                >
                  <span className="font-num text-[10px] text-[#686257] mr-1.5">{timeStr}</span>
                  <span className={colorClass}>{log.message}</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
};
