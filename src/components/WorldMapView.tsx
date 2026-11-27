import React, { useState } from 'react';
import { ITEMS } from '../game/data/items';
import { getMapMonsters, getMapNpcs, MAP_LIST, MAPS } from '../game/data/maps';
import { getRealmByIndex } from '../game/data/realms';
import { QUESTS } from '../game/data/techniques';
import { DerivedStats, GameState } from '../game/types';

interface WorldMapViewProps {
  state: GameState;
  stats: DerivedStats;
  onTravelMap: (mapId: string) => void;
  onStartCombat: (mapId: string, monsterId: string, autoContinue: boolean) => void;
  onBuyShopItem: (npcId: string, itemId: string, qty: number) => void;
  onRestSafeZone: () => void;
  onAcceptQuest: (questId: string) => void;
  onClaimQuest: (questId: string) => void;
  onStartGather: (actionId: string) => void;
}

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  state,
  stats,
  onTravelMap,
  onStartCombat,
  onBuyShopItem,
  onRestSafeZone,
  onAcceptQuest,
  onClaimQuest,
}) => {
  const [selectedMapId, setSelectedMapId] = useState<string>(state.currentMapId);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);

  const selectedMap = MAPS[selectedMapId] ?? MAPS.novice_village;
  const isUnlocked = state.unlockedMaps.includes(selectedMap.id);
  const npcs = getMapNpcs(selectedMap.id);
  const monsters = getMapMonsters(selectedMap.id);
  const activeNpc = npcs.find((n) => n.id === activeNpcId) ?? npcs[0] ?? null;

  const safeMaps = MAP_LIST.filter((m) => m.type === 'safe');
  const adventureMaps = MAP_LIST.filter((m) => m.type === 'adventure');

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
          已解锁区域 <strong className="font-num text-[#E2C896]">{state.unlockedMaps.length}</strong> / {MAP_LIST.length}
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
                      推荐战力：<span className="font-num">{selectedMap.recommendedPower}</span>
                    </>
                  )}
                </div>
                <h2 className="font-serif-title text-2xl font-bold text-[#F5EFE3] mt-0.5">
                  {selectedMap.name}
                </h2>
              </div>
              {selectedMap.type === 'safe' && isUnlocked && (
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
            <p className="text-sm text-[#D6CEBE]">{selectedMap.description}</p>
            <p className="text-xs text-[#8E8677] italic">{selectedMap.flavorText}</p>
            <div className="text-xs text-[#A8A090] pt-1">
              特色产出：{selectedMap.specialResources.join(' · ')}
            </div>
          </div>

          {!isUnlocked ? (
            <div className="p-4 bg-[#1C1717] border border-[#B84A39]/35 rounded-xs text-sm text-[#E08A7C]">
              此区域尚未解锁。解锁要求：
              {selectedMap.unlockCondition.requireImmortal
                ? '需完成「破武入道」，觉醒五行灵根踏入炼气期。'
                : `境界达到【${getRealmByIndex(selectedMap.unlockCondition.minRealmIndex ?? 0).fullName}】。`}
            </div>
          ) : selectedMap.type === 'safe' ? (
            /* Safe Zone NPCs & Shop Interface */
            <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-5 pt-2 border-t border-[#E8E2D5]/8">
              <div className="space-y-2">
                <div className="text-xs text-[#8E8677] font-medium">区域人物</div>
                {npcs.map((npc) => (
                  <button
                    key={npc.id}
                    type="button"
                    onClick={() => setActiveNpcId(npc.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xs border transition-colors cursor-pointer ${
                      activeNpc?.id === npc.id
                        ? 'bg-[#1E242E] border-[#C9A96E]/60 text-[#F5EFE3]'
                        : 'bg-[#181C24] border-[#E8E2D5]/6 text-[#A8A090] hover:text-[#F5EFE3]'
                    }`}
                  >
                    <div className="text-sm font-semibold">{npc.name}</div>
                    <div className="text-[11px] text-[#8E8677]">{npc.role}</div>
                  </button>
                ))}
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
                  </div>

                  {/* NPC Related Quests */}
                  {QUESTS.filter((q) => q.giverNpcId === activeNpc.id).length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#C9A96E]">相关任务</div>
                      {QUESTS.filter((q) => q.giverNpcId === activeNpc.id).map((q) => {
                        const qState = state.quests[q.id];
                        const prereqMet =
                          !q.prereqQuestId || state.quests[q.prereqQuestId]?.status === 'claimed';
                        if (!prereqMet && !qState) return null;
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
                                <button
                                  type="button"
                                  onClick={() => onAcceptQuest(q.id)}
                                  className="px-3.5 py-1.5 bg-[#C9A96E] text-[#111317] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
                                >
                                  接取任务
                                </button>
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
                                <span className="text-xs text-[#A8A090]">进行中</span>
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
                          当前铜钱：{state.copper.toLocaleString()}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {activeNpc.shopItems.map((si) => {
                          const def = ITEMS[si.itemId];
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
          ) : (
            /* Adventure Zone Monster List */
            <div className="space-y-3 pt-2 border-t border-[#E8E2D5]/8">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#E2C896] tracking-wider">
                  区域怪物分布（点击即可开始自动挂机或挑战首领）
                </h3>
                <span className="text-xs text-[#A8A090]">
                  我的战力：<strong className="font-num text-[#E2C896]">{stats.combatPower}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {monsters.map((mob) => {
                  const tierLabel =
                    mob.tier === 'boss'
                      ? '首领'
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

                  return (
                    <div
                      key={mob.id}
                      className="p-3.5 bg-[#1A1F29] border border-[#E8E2D5]/8 rounded-xs flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <span className="text-sm font-bold text-[#F5EFE3]">{mob.name}</span>
                            <span className={`text-xs font-medium ${tierColor}`}>{tierLabel}</span>
                          </div>
                          <span className="font-num text-xs text-[#A8A090]">Lv.{mob.level}</span>
                        </div>
                        <p className="text-xs text-[#8E8677] mt-1">{mob.description}</p>
                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#BDB5A5] font-num">
                          <span>HP {mob.hp}</span>
                          <span>攻 {mob.atk}</span>
                          <span>防 {mob.def}</span>
                          <span>已击杀 {kills}</span>
                        </div>
                        <div className="mt-1.5 text-[11px] text-[#8E8677]">
                          主要掉落：
                          {mob.drops
                            .slice(0, 3)
                            .map((d) => ITEMS[d.itemId]?.name ?? d.itemId)
                            .join('、')}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onStartCombat(selectedMap.id, mob.id, true)}
                          className={`flex-1 py-2 text-xs font-semibold rounded-xs transition-colors cursor-pointer ${
                            mob.tier === 'boss'
                              ? 'bg-[#B84A39] hover:bg-[#CC5A48] text-[#F5EFE3]'
                              : 'bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317]'
                          }`}
                        >
                          {mob.tier === 'boss' ? '挑战首领（自动连战）' : '开始自动挂机'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
