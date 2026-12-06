import React from 'react';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_EMPEROR_TOMB_MAP_IDS,
  VOLUME12_FOUR_POLES_MAP_IDS,
  VOLUME12_MAPS,
  VOLUME12_NETHERWORLD_MAP_IDS,
  VOLUME12_R29_INTERNAL_TIERS,
  VOLUME12_SOUL_RIVER_MAP_IDS,
  VOLUME12_TEN_FIEND_IDS,
} from '../game/data/volume12WorldData';
import { MONSTERS } from '../game/data/maps';
import {
  checkVolume12EntryEligibility,
  getR29InternalTierAdvanceReadiness,
  getV12CorruptionResistance,
  getVolume12R29TierInfo,
  hasAllThreeMainChannelsCompleted,
} from '../game/systems/volume12System';
import { GameState } from '../game/types';

interface Volume12ViewProps {
  state: GameState;
  onEnterVolume12: () => void;
  onTravelMap: (mapId: string) => void;
  onPurifyCorruption: () => void;
  onUsePurifyPill: (itemId: 'pill_v12_clear_origin_elixir' | 'pill_v12_pure_lotus_dew') => void;
  onTriggerAltarBattle: (route: 'force' | 'sages') => void;
  onRetreatAltarBattle: () => void;
  onResolveEnding: (preferred: 'seal_darkness' | 'shatter_origin') => void;
}

export const Volume12View: React.FC<Volume12ViewProps> = ({
  state,
  onEnterVolume12,
  onTravelMap,
  onPurifyCorruption,
  onUsePurifyPill,
  onTriggerAltarBattle,
  onRetreatAltarBattle,
  onResolveEnding,
}) => {
  const entryGate = checkVolume12EntryEligibility(state);
  const v12 = state.volume12;
  const r29Tier = getVolume12R29TierInfo(state);
  const tierReadiness = getR29InternalTierAdvanceReadiness();
  const threeChannelsDone = hasAllThreeMainChannelsCompleted(state);
  const resistPct = Math.round(getV12CorruptionResistance(state) * 100);
  const unlockedV12Count = VOLUME12_ALL_MAP_IDS.filter((id) => state.unlockedMaps.includes(id)).length;

  return (
    <div className="space-y-6" data-testid="volume12-view">
      <div className="p-5 bg-[#151921] border border-[#C9A96E]/35 rounded-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] tracking-[0.2em] text-[#C9A96E]">
              第十二卷《诡异高原》 · 28 张正式地图（七篇主线 24 图 + 古地府隐藏 4 图）
            </div>
            <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3] mt-1">
              诡异高原总览 · 三道合流至终极破源
            </h1>
          </div>
          {!v12?.enteredAt ? (
            <button
              type="button"
              disabled={!entryGate.eligible}
              onClick={onEnterVolume12}
              className={`px-4 py-2 text-xs font-semibold rounded-xs border transition-colors ${
                entryGate.eligible
                  ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] cursor-pointer hover:bg-[#DFC18A]'
                  : 'bg-[#1D222D] text-[#7D7668] border-[#E8E2D5]/10 cursor-not-allowed'
              }`}
            >
              循坐标开启三条主通道
            </button>
          ) : (
            <span className="px-3 py-1 text-xs rounded-xs bg-[#1E2A23] text-[#67B996] border border-[#67B996]/35">
              已解锁 {unlockedV12Count} / 28 张第十二卷地图
            </span>
          )}
        </div>

        {!v12?.enteredAt && !entryGate.eligible && (
          <div className="text-xs text-[#D5A36A] bg-[#211A14] border border-[#D5A36A]/30 px-3 py-2 rounded-xs">
            开启条件提示：{entryGate.reason}
          </div>
        )}
      </div>

      {/* Main Channels & Ancient Netherworld Gate Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            title: '主通道一 · 魂河',
            done: Boolean(v12?.completedChannels.soulRiver),
            maps: VOLUME12_SOUL_RIVER_MAP_IDS,
          },
          {
            title: '主通道二 · 天帝葬坑',
            done: Boolean(v12?.completedChannels.emperorTomb),
            maps: VOLUME12_EMPEROR_TOMB_MAP_IDS,
          },
          {
            title: '主通道三 · 四极浮土',
            done: Boolean(v12?.completedChannels.fourPoles),
            maps: VOLUME12_FOUR_POLES_MAP_IDS,
          },
          {
            title: '独立隐藏线 · 古地府',
            done: Boolean(v12?.primordialResearch.netherworldEvidenceFound),
            maps: VOLUME12_NETHERWORLD_MAP_IDS,
            isOptional: true,
          },
        ].map((ch) => (
          <div key={ch.title} className="p-3.5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F5EFE3]">{ch.title}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-xs ${
                  ch.done
                    ? 'bg-[#1B2B23] text-[#67B996]'
                    : ch.isOptional
                      ? 'bg-[#1D2030] text-[#9EB2EC]'
                      : 'bg-[#221D18] text-[#D9A76A]'
                }`}
              >
                {ch.done ? '已完成' : ch.isOptional ? '独立非必选' : '进行中'}
              </span>
            </div>
            <div className="space-y-1">
              {ch.maps.map((mid) => {
                const m = VOLUME12_MAPS[mid];
                const unlocked = state.unlockedMaps.includes(mid);
                return (
                  <button
                    key={mid}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onTravelMap(mid)}
                    className={`w-full text-left px-2 py-1 text-[11px] rounded-xs border transition-colors ${
                      state.currentMapId === mid
                        ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                        : unlocked
                          ? 'bg-[#191E28] text-[#E8E2D5] border-[#E8E2D5]/10 hover:border-[#C9A96E]/60 cursor-pointer'
                          : 'bg-[#11141B] text-[#6A655B] border-transparent cursor-not-allowed'
                    }`}
                  >
                    {m.name} {!unlocked ? '(未解锁)' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* R29 Internal Tiers & Independent V12 Corruption */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#E2C896]">R29 内部高阶进阶骨架（保留 30 基础境界）</h2>
            <span className="text-xs text-[#67B996]">当前：{r29Tier.label}</span>
          </div>
          <p className="text-[11px] text-[#A8A090]">
            {tierReadiness.reason} 当前绝不新增 R30/R31 或开放祭道之上自动突破。
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
            {VOLUME12_R29_INTERNAL_TIERS.map((entry) => (
              <div
                key={entry.tier}
                className={`px-2 py-1 text-[10px] rounded-xs border ${
                  entry.tier === r29Tier.tier
                    ? 'bg-[#C9A96E]/20 border-[#C9A96E] text-[#F5EFE3]'
                    : 'bg-[#11141B] border-[#E8E2D5]/8 text-[#7C766A]'
                }`}
              >
                {entry.label}
              </div>
            ))}
          </div>
          <div className="text-[11px] text-[#9CA6B8]">
            三条主通道合流开启高原外围状态：
            <strong className={threeChannelsDone ? 'text-[#67B996] ml-1' : 'text-[#D5A36A] ml-1'}>
              {threeChannelsDone ? '已满足（可入 XII-10~13）' : '须魂河+葬坑+四极全部完成'}
            </strong>
          </div>
        </div>

        <div className="p-4 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#E2C896]">第十二卷独立不祥侵蚀监测</h2>
            <span className="text-xs font-num text-[#E8E2D5]">
              {(v12?.v12Corruption ?? 0).toFixed(1)} / 100（抗性 {resistPct}%）
            </span>
          </div>
          <p className="text-[11px] text-[#A8A090]">
            与 V9-V10 黑暗侵蚀、V11 上苍侵蚀严格隔离；离线挂机自动封顶于 60（永不离线强制堕化），仅第七篇主动临界态 ≥95 触发堕入不祥坏结局。
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onPurifyCorruption}
              className="px-3 py-1.5 text-xs bg-[#1E2A23] text-[#67B996] border border-[#67B996]/40 rounded-xs cursor-pointer hover:bg-[#25372D]"
            >
              免费静心净蚀 (-40)
            </button>
            <button
              type="button"
              onClick={() => onUsePurifyPill('pill_v12_clear_origin_elixir')}
              className="px-3 py-1.5 text-xs bg-[#1A202D] text-[#DFD3FA] border border-[#B496EC]/35 rounded-xs cursor-pointer hover:bg-[#232B3D]"
            >
              清源稳神丹 (-40)
            </button>
            <button
              type="button"
              onClick={() => onUsePurifyPill('pill_v12_pure_lotus_dew')}
              className="px-3 py-1.5 text-xs bg-[#1A202D] text-[#E2C896] border border-[#C9A96E]/35 rounded-xs cursor-pointer hover:bg-[#232B3D]"
            >
              净世莲心露 (-65)
            </button>
          </div>
        </div>
      </div>

      {/* Ten Fiends / Anlan / 10 Ancestors & Final Altar Control */}
      <div className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#F5EFE3]">十凶 · 安澜 · 十大始祖与终极破源控制</h2>
          <span className="text-xs text-[#A8A090]">
            十凶：{v12?.tenFiendsDefeated.length ?? 0} / {VOLUME12_TEN_FIEND_IDS.length} · 始祖：
            {VOLUME12_ANCESTOR_BOSS_IDS.filter((id) => v12?.ancestorsTracker[id]?.permanentlyTerminated).length} / 10 寂灭
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {VOLUME12_ANCESTOR_BOSS_IDS.map((aid) => {
            const mon = MONSTERS[aid];
            const rec = v12?.ancestorsTracker[aid];
            return (
              <div
                key={aid}
                className="px-2 py-1.5 text-[11px] bg-[#11141B] border border-[#E8E2D5]/8 rounded-xs"
              >
                <div className="text-[#E8E2D5] truncate">{mon?.name ?? aid}</div>
                <div className="text-[10px] text-[#8E8677]">
                  {rec?.permanentlyTerminated
                    ? '已彻底寂灭'
                    : rec?.revivalObservedCount
                      ? `已复生 ${rec.revivalObservedCount} 次`
                      : '待迎战'}
                </div>
              </div>
            );
          })}
        </div>

        {v12?.altarFinalBattle?.active ? (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8E2D5]/10">
            <span className="text-xs text-[#E5A95E]">
              独立终局战斗状态进行中（路线：{v12.altarFinalBattle.route === 'sages' ? '借先贤之力' : '强攻破源'}）
            </span>
            <button
              type="button"
              onClick={onRetreatAltarBattle}
              className="px-3 py-1 text-xs bg-[#2A2018] text-[#F0B27A] border border-[#F0B27A]/40 rounded-xs cursor-pointer"
            >
              安全撤回祭坛外围
            </button>
            <button
              type="button"
              onClick={() => onResolveEnding('shatter_origin')}
              className="px-3 py-1 text-xs bg-[#C9A96E] text-[#111317] font-semibold rounded-xs cursor-pointer"
            >
              结算终局破源判定
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8E2D5]/10">
            <button
              type="button"
              onClick={() => onTriggerAltarBattle('force')}
              className="px-3 py-1 text-xs bg-[#1E2330] text-[#E8E2D5] border border-[#E8E2D5]/20 rounded-xs cursor-pointer"
            >
              XII-24 主动触发最终战（路线A·强攻破源）
            </button>
            <button
              type="button"
              onClick={() => onTriggerAltarBattle('sages')}
              className="px-3 py-1 text-xs bg-[#212738] text-[#DFD3FA] border border-[#B496EC]/35 rounded-xs cursor-pointer"
            >
              XII-24 主动触发最终战（路线B·借先贤之力）
            </button>
            {v12?.copperCoffinLordPrereqUnlocked && (
              <span className="text-xs text-[#67B996]">
                已达成真结局：解锁【祭道之上·三世铜棺之主】挑战前置（保留原著终局保护）
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
