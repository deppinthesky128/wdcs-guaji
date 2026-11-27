import React, { useState } from 'react';
import { ITEMS } from '../game/data/items';
import { getMapMonsters, MAP_LIST, MAPS, MONSTERS } from '../game/data/maps';
import { ELEMENT_LABELS } from '../game/data/realms';
import { TECHNIQUES } from '../game/data/techniques';
import { AutoSettings, DerivedStats, GameState } from '../game/types';

interface CombatViewProps {
  state: GameState;
  stats: DerivedStats;
  onStartCombat: (mapId: string, monsterId: string, autoContinue: boolean) => void;
  onStopCombat: () => void;
  onUpdateSettings: (patch: Partial<AutoSettings>) => void;
}

export const CombatView: React.FC<CombatViewProps> = ({
  state,
  stats,
  onStartCombat,
  onStopCombat,
  onUpdateSettings,
}) => {
  const adventureMaps = MAP_LIST.filter(
    (m) => m.type === 'adventure' && state.unlockedMaps.includes(m.id)
  );
  const defaultMapId =
    state.activity.type === 'combat'
      ? state.activity.mapId
      : MAPS[state.currentMapId]?.type === 'adventure'
        ? state.currentMapId
        : adventureMaps[0]?.id ?? 'bamboo_forest';

  const [selectedMapId, setSelectedMapId] = useState(defaultMapId);
  const currentMap = MAPS[selectedMapId] ?? MAPS.bamboo_forest;
  const mapMonsters = getMapMonsters(currentMap.id);

  const isFighting = state.activity.type === 'combat';
  const activeMob =
    isFighting && state.combat.activeMonsterId
      ? MONSTERS[state.combat.activeMonsterId]
      : isFighting && state.activity.type === 'combat'
        ? MONSTERS[state.activity.monsterId]
        : null;

  const playerInterval = Math.max(0.35, 1 / Math.max(0.3, stats.attackSpeed));
  const playerAtkPct = isFighting
    ? Math.min(100, (state.combat.playerAttackTimer / playerInterval) * 100)
    : 0;

  const mobInterval = activeMob ? Math.max(0.5, 1 / Math.max(0.3, activeMob.attackSpeed)) : 1;
  const mobAtkPct =
    isFighting && activeMob
      ? Math.min(100, (state.combat.monsterAttackTimer / mobInterval) * 100)
      : 0;

  const playerHpPct = Math.max(0, Math.min(100, (state.currentHp / Math.max(1, stats.maxHp)) * 100));
  const mobHpPct = activeMob
    ? Math.max(0, Math.min(100, (state.combat.monsterHp / Math.max(1, activeMob.hp)) * 100))
    : 0;

  const healItems = state.inventory.filter(
    (i) => (ITEMS[i.itemId]?.consumeEffect?.healHp ?? 0) > 0
  );
  const equippedActiveSkills = Object.values(state.techniques)
    .filter((t) => t.equipped && TECHNIQUES[t.id]?.activeSkill)
    .map((t) => ({ progress: t, def: TECHNIQUES[t.id] }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">挂机演武场</h1>
          <p className="text-xs text-[#A8A090] mt-1">
            选择已解锁的冒险地图与目标怪物，角色将自动攻击、释放武学、自动回血并拾取战利品。
          </p>
        </div>
        {isFighting && (
          <button
            type="button"
            onClick={onStopCombat}
            className="px-4 py-2 border border-[#B84A39]/50 text-[#E08A7C] hover:bg-[#B84A39]/15 text-xs rounded-xs cursor-pointer whitespace-nowrap"
          >
            撤出当前战斗
          </button>
        )}
      </div>

      {/* Live Battle Arena Panel */}
      <section className="p-5 bg-[#151921] border border-[#C9A96E]/20 rounded-xs space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          {/* Player Side */}
          <div className="space-y-3 p-4 bg-[#191E28] border border-[#E8E2D5]/8 rounded-xs">
            <div className="flex items-baseline justify-between">
              <span className="font-serif-title text-lg font-bold text-[#F5EFE3]">
                {state.playerName}
              </span>
              <span className="font-num text-xs text-[#E2C896]">
                战力 {stats.combatPower}
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#C87E72]">气血</span>
                <span className="font-num">
                  {Math.round(state.currentHp)} / {stats.maxHp}
                </span>
              </div>
              <div className="h-2.5 bg-[#0F1218] rounded-xs overflow-hidden">
                <div
                  className="h-full bg-[#B84A39] transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${playerHpPct / 100})` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] text-[#8E8677] mb-1">
                <span>出招蓄力</span>
                <span className="font-num">{stats.attackSpeed.toFixed(2)} 次/秒</span>
              </div>
              <div className="h-1.5 bg-[#0F1218] rounded-xs overflow-hidden">
                <div
                  className="h-full bg-[#C9A96E] transition-transform duration-100 origin-left"
                  style={{ transform: `scaleX(${playerAtkPct / 100})` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#A8A090] font-num pt-1">
              <span>攻 {stats.atk}</span>
              <span>防 {stats.def}</span>
              <span>暴 {(stats.critRate * 100).toFixed(0)}%</span>
              <span>闪 {(stats.dodgeRate * 100).toFixed(0)}%</span>
            </div>
          </div>

          {/* Monster Side */}
          <div
            key={state.combat.lastPlayerHitAt}
            className={`space-y-3 p-4 bg-[#191E28] border border-[#E8E2D5]/8 rounded-xs ${
              isFighting && state.combat.lastPlayerHitAt > 0 ? 'animate-hit-flash' : ''
            }`}
          >
            {activeMob ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <span className="font-serif-title text-lg font-bold text-[#E07A68]">
                      {activeMob.name}
                    </span>
                    {activeMob.element && (
                      <span
                        className="ml-2 text-xs font-medium"
                        style={{ color: ELEMENT_LABELS[activeMob.element].color }}
                      >
                        [{ELEMENT_LABELS[activeMob.element].name}行]
                      </span>
                    )}
                  </div>
                  <span className="font-num text-xs text-[#A8A090]">
                    Lv.{activeMob.level}
                    {state.combat.lastDamageText && (
                      <span className="ml-2 text-[#E2C896] font-semibold">
                        {state.combat.lastDamageText}
                      </span>
                    )}
                  </span>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#E07A68]">
                      {state.combat.respawnTimer > 0 ? '搜寻下一目标中...' : '敌方气血'}
                    </span>
                    <span className="font-num">
                      {Math.round(state.combat.monsterHp)} / {activeMob.hp}
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#0F1218] rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-[#C95C4B] transition-transform duration-150 origin-left"
                      style={{ transform: `scaleX(${mobHpPct / 100})` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-[#8E8677] mb-1">
                    <span>敌方反击蓄力</span>
                    <span className="font-num">{activeMob.attackSpeed.toFixed(2)} 次/秒</span>
                  </div>
                  <div className="h-1.5 bg-[#0F1218] rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-[#8B534A] transition-transform duration-100 origin-left"
                      style={{ transform: `scaleX(${mobAtkPct / 100})` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#A8A090] font-num pt-1">
                  <span>攻 {activeMob.atk}</span>
                  <span>防 {activeMob.def}</span>
                  <span>经验 +{activeMob.xpReward}</span>
                  <span>修为 +{activeMob.cultivationReward}</span>
                </div>
              </>
            ) : (
              <div className="py-8 text-center space-y-2">
                <div className="text-sm text-[#A8A090]">当前未处于战斗状态</div>
                <div className="text-xs text-[#706A5F]">
                  请在下方选择地图与怪物开始自动挂机
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Active Skills Cooldown Strip & Combat Automation Controls */}
        <div className="pt-3 border-t border-[#E8E2D5]/8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[#8E8677]">已装配主动招式：</span>
            {equippedActiveSkills.length === 0 ? (
              <span className="text-[#706A5F]">暂无主动技能</span>
            ) : (
              equippedActiveSkills.map(({ def }) => {
                const cd = state.combat.skillCooldowns[def.id] ?? 0;
                return (
                  <span key={def.id} className="text-[#E2C896] font-num">
                    {def.activeSkill?.name}
                    <span className="text-[#8E8677] ml-1">
                      {cd > 0 ? `(${cd.toFixed(1)}s)` : '(就绪)'}
                    </span>
                  </span>
                );
              })
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-1.5 text-[#D6CEBE] cursor-pointer">
              <input
                type="checkbox"
                checked={state.settings.autoCastSkills}
                onChange={(e) => onUpdateSettings({ autoCastSkills: e.target.checked })}
                className="accent-[#C9A96E]"
              />
              自动施放武学
            </label>
            <label className="flex items-center gap-1.5 text-[#D6CEBE]">
              <span>回血阈值</span>
              <select
                value={state.settings.autoEatThreshold}
                onChange={(e) =>
                  onUpdateSettings({ autoEatThreshold: Number(e.target.value) })
                }
                className="bg-[#1A1F29] border border-[#E8E2D5]/15 px-2 py-1 rounded-xs text-xs text-[#F5EFE3]"
              >
                <option value={0.3}>30%</option>
                <option value={0.5}>50%</option>
                <option value={0.7}>70%</option>
              </select>
            </label>
            <span className="text-[#8E8677]">
              行囊伤药/干粮：
              <strong className="font-num text-[#67B996]">
                {healItems.reduce((s, i) => s + i.quantity, 0)}
              </strong>{' '}
              份
            </span>
          </div>
        </div>
      </section>

      {/* Map & Monster Quick Selector */}
      <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-4">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#E8E2D5]/8 pb-3">
          {adventureMaps.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMapId(m.id)}
              className={`px-3.5 py-1.5 text-xs rounded-xs transition-colors cursor-pointer whitespace-nowrap ${
                selectedMapId === m.id
                  ? 'bg-[#C9A96E] text-[#111317] font-semibold'
                  : 'bg-[#1A1F29] text-[#A8A090] hover:text-[#F5EFE3]'
              }`}
            >
              {m.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {mapMonsters.map((mob) => {
            const isTarget =
              state.activity.type === 'combat' && state.activity.monsterId === mob.id;
            return (
              <div
                key={mob.id}
                className={`p-3.5 rounded-xs border flex flex-col justify-between gap-2.5 ${
                  isTarget
                    ? 'bg-[#211A1A] border-[#B84A39]'
                    : 'bg-[#1A1F29] border-[#E8E2D5]/8'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="text-sm font-bold text-[#F5EFE3] truncate">{mob.name}</span>
                      <span
                        className={`text-[11px] font-medium shrink-0 ${
                          mob.tier === 'boss'
                            ? 'text-[#E07A68]'
                            : mob.tier === 'elite'
                              ? 'text-[#E2C896]'
                              : mob.tier === 'treasure'
                                ? 'text-[#D3A6D8]'
                                : 'text-[#8E8677]'
                        }`}
                      >
                        {mob.tier === 'boss'
                          ? '首领'
                          : mob.tier === 'elite'
                            ? '精英'
                            : mob.tier === 'treasure'
                              ? '珍宝'
                              : '普通'}
                      </span>
                    </div>
                    <span className="font-num text-xs text-[#A8A090] shrink-0">Lv.{mob.level}</span>
                  </div>
                  <div className="text-[11px] text-[#8E8677] mt-1 font-num">
                    HP {mob.hp} · 攻 {mob.atk} · 防 {mob.def}
                  </div>
                  <div className="text-[11px] text-[#A8A090] mt-1">
                    掉落：{mob.drops.map((d) => ITEMS[d.itemId]?.name).join(' / ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onStartCombat(currentMap.id, mob.id, true)}
                  className={`w-full py-2 text-xs font-semibold rounded-xs transition-colors cursor-pointer ${
                    isTarget
                      ? 'bg-[#B84A39] text-[#F5EFE3]'
                      : 'bg-[#232936] hover:bg-[#C9A96E] hover:text-[#111317] text-[#E2C896]'
                  }`}
                >
                  {isTarget ? '正在挂机讨伐中' : mob.tier === 'boss' ? '挑战首领' : '挂机讨伐'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
