import React, { useEffect, useState } from 'react';
import { COMBAT_STYLE_LIST, COMBAT_STYLES } from '../game/data/combatStylesData';
import { ITEMS } from '../game/data/items';
import { MONSTERS } from '../game/data/maps';
import { ELEMENT_LABELS } from '../game/data/realms';
import { TECHNIQUES } from '../game/data/techniques';
import { formatCompactCn } from '../game/format';
import {
  ensureCombatBuildState,
  getActiveSkillsForStrategy,
} from '../game/systems/combatBuildSystem';
import {
  checkBossAvailability,
  getCombatViewFollowMapId,
  getEffectiveRespawnSec,
} from '../game/systems/combatSystem';
import { formatCountdownMmSs } from '../game/systems/explorationSystem';
import {
  getDisplayItem,
  getDisplayMap,
  getDisplayMonster,
  getVisibleMaps,
  getVisibleMonsters,
  isTechniqueActive,
} from '../game/systems/modSystem';
import {
  V11_CORRUPTION_CRITICAL_THRESHOLD,
  V11_CORRUPTION_RESIST_CAP,
} from '../game/data/aboveHeavensSystemsData';
import {
  getV11CorruptionResistance,
  getV11CorruptionTierInfo,
  isV11Map,
} from '../game/systems/v11CorruptionSystem';
import {
  evaluateV12CombatMechFactor,
  evaluateV12CorruptionEnvMultiplier,
  getV12CorruptionResistance,
  isV12Map,
  V12_CORRUPTION_RESIST_CAP,
} from '../game/systems/volume12System';
import { getV12C03CombatHudSnapshot } from '../game/systems/volume12C03CombatMech';
import { getV12C04CombatHudSnapshot } from '../game/systems/volume12C04CombatMech';
import { getV12C05CombatHudSnapshot } from '../game/systems/volume12C05CombatMech';
import { getDropPityKey, getDropPityThreshold } from '../game/systems/pityAndSupplySystem';
import {
  AutoCombatStrategy,
  AutoSettings,
  CombatStyleId,
  DerivedStats,
  GameState,
  SkillCastCondition,
  SkillRuleEntry,
  TargetPriority,
} from '../game/types';

const CAST_CONDITION_LABELS: Record<SkillCastCondition, string> = {
  always: '冷却完毕即放',
  boss_or_elite: '仅精英/首领',
  enemy_low_hp: '敌方残血(≤35%)',
  player_low_hp: '自身气血≤60%',
  qi_above_50: '真气≥50%才放',
};

interface CombatViewProps {
  state: GameState;
  stats: DerivedStats;
  onStartCombat: (mapId: string, monsterId: string, autoContinue: boolean) => void;
  onStopCombat: () => void;
  onUpdateSettings: (patch: Partial<AutoSettings>) => void;
  onSelectCombatStyle: (styleId: CombatStyleId) => void;
  onUpdateCombatStrategy: (patch: Partial<AutoCombatStrategy>) => void;
  onReorderSkillRule: (techniqueId: string, direction: 'up' | 'down') => void;
  onUpdateSkillRule: (
    techniqueId: string,
    patch: Partial<Pick<SkillRuleEntry, 'enabled' | 'condition'>>
  ) => void;
  onSaveCombatPreset: (name: string) => void;
  onApplyCombatPreset: (presetId: string) => void;
  onDeleteCombatPreset: (presetId: string) => void;
  onOpenVolume12?: () => void;
}

export const CombatView: React.FC<CombatViewProps> = ({
  state,
  stats,
  onStartCombat,
  onStopCombat,
  onUpdateSettings,
  onSelectCombatStyle,
  onUpdateCombatStrategy,
  onReorderSkillRule,
  onUpdateSkillRule,
  onSaveCombatPreset,
  onApplyCombatPreset,
  onDeleteCombatPreset,
  onOpenVolume12,
}) => {
  const adventureMaps = getVisibleMaps(state)
    .filter((m) => state.unlockedMaps.includes(m.id) && getVisibleMonsters(state, m.id).length > 0)
    .map((m) => getDisplayMap(state, m.id));
  const defaultMapId =
    state.activity.type === 'combat'
      ? state.activity.mapId
      : adventureMaps.some((m) => m.id === state.currentMapId)
        ? state.currentMapId
        : adventureMaps[0]?.id ?? 'bamboo_forest';

  const [selectedMapId, setSelectedMapId] = useState(defaultMapId);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [showStrategyDrawer, setShowStrategyDrawer] = useState(true);

  const combatBuild = ensureCombatBuildState(state);
  const activeStyle = COMBAT_STYLES[combatBuild.activeStyleId];
  const skillRules = getActiveSkillsForStrategy(state);

  // Follow the combat/current map only when it actually changes. Depending on the
  // `state.activity` object here re-fired every game tick (state is cloned every
  // 100ms) and snapped the map tab back to the combat map right after each click.
  const followMapId = getCombatViewFollowMapId(state);
  const followIsCombat = state.activity.type === 'combat';
  useEffect(() => {
    if (followIsCombat || adventureMaps.some((m) => m.id === followMapId)) {
      setSelectedMapId(followMapId);
    }
  }, [followMapId, followIsCombat]);

  const safeSelectedMapId = adventureMaps.some((m) => m.id === selectedMapId)
    ? selectedMapId
    : adventureMaps[0]?.id ?? 'bamboo_forest';
  const currentMap = getDisplayMap(state, safeSelectedMapId);
  const mapMonsters = getVisibleMonsters(state, currentMap.id)
    .filter((mob) => !mob.excludeFromRandomMapPool)
    .map((mob) => getDisplayMonster(state, mob.id) ?? mob);

  const isFighting = state.activity.type === 'combat';
  const activeMob =
    isFighting && state.combat.activeMonsterId
      ? getDisplayMonster(state, state.combat.activeMonsterId) ?? MONSTERS[state.combat.activeMonsterId]
      : isFighting && state.activity.type === 'combat'
        ? getDisplayMonster(state, state.activity.monsterId) ?? MONSTERS[state.activity.monsterId]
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
    .filter((t) => t.equipped && isTechniqueActive(state, t.id) && TECHNIQUES[t.id]?.activeSkill)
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
                战力 {formatCompactCn(stats.combatPower)}
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#C87E72]">气血</span>
                <span className="font-num">
                  {formatCompactCn(Math.round(state.currentHp))} / {formatCompactCn(stats.maxHp)}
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
              <span>攻 {formatCompactCn(stats.atk)}</span>
              <span>防 {formatCompactCn(stats.def)}</span>
              <span>暴 {(stats.critRate * 100).toFixed(0)}%</span>
              <span>闪 {(stats.dodgeRate * 100).toFixed(0)}%</span>
              <span className="text-[#E2C896]">{activeStyle.name}</span>
            </div>
            {combatBuild.activeBuffs.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-num text-[#7EC8A7]">
                {combatBuild.activeBuffs.map((b) => (
                  <span key={b.id} className="px-1.5 py-0.5 bg-[#4C9A7A]/15 border border-[#4C9A7A]/35 rounded-xs">
                    {b.name} {Math.ceil(b.remainingSec)}s
                  </span>
                ))}
              </div>
            )}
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

                {state.combat.bossPhaseState && (
                  <div
                    data-testid="boss-phase-hud"
                    className="p-2.5 bg-[#141822] border border-[#C9A96E]/30 rounded-xs space-y-1.5 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-[#E2C896]">
                        阶段 {state.combat.bossPhaseState.currentPhaseIndex} /{' '}
                        {activeMob.phases?.length ?? 1} ·{' '}
                        {state.combat.bossPhaseState.currentPhaseName}
                      </span>
                      {state.combat.bossPhaseState.invulnerableRemainingSec > 0 && (
                        <span className="font-num text-[11px] text-[#E07A68] font-semibold">
                          法则无敌 {state.combat.bossPhaseState.invulnerableRemainingSec.toFixed(1)}s
                        </span>
                      )}
                    </div>
                    {state.combat.bossPhaseState.monsterId === 'v12_boss_soul_river_emperor' && (
                      <div className="text-xs text-[#E2C896]">
                        万魂归流 · {state.combat.bossPhaseState.currentPhaseIndex === 3
                          ? '逆流反噬，侵袭已解除'
                          : state.combat.bossPhaseState.currentPhaseIndex === 2 && state.combat.bossPhaseState.shieldHp <= 0
                            ? '护盾已破，侵袭已解除'
                            : (state.combat.bossPhaseState.mechElapsedSec ?? 0) % 10 < 5
                              ? '魂河侵袭，输出受压制' : '侵袭间歇，趁隙出手'}
                      </div>
                    )}
                    {state.combat.bossPhaseState.monsterId === 'v12_boss_tomb_coffin_emperor' && (
                      <div className="text-xs text-[#E2C896] space-y-0.5" data-testid="combat-v12-tomb-mechanic">
                        <div>
                          帝尸回生 · {state.combat.bossPhaseState.currentPhaseIndex === 1
                            ? '葬灭帝躯减伤中，每 10 秒回复生命（首次回血需满 10 秒）'
                            : state.combat.bossPhaseState.currentPhaseIndex === 2
                              ? '黑棺回生：单次复苏已触发，无敌 0 秒，复苏期可正常受伤'
                              : '回生断绝：击至生命真实归零方可结算击败奖励'}
                        </div>
                        <div>
                          复苏次数 {state.combat.bossPhaseState.channelTotals?.revivals ?? 0} / 1
                          {state.combat.bossPhaseState.channelTotals && state.combat.bossPhaseState.channelTotals.periodicHeal > 0
                            ? ` · 累计周期回血 ${formatCompactCn(state.combat.bossPhaseState.channelTotals.periodicHeal)}`
                            : ''}
                        </div>
                      </div>
                    )}
                    {state.combat.bossPhaseState.monsterId === 'v12_boss_four_poles_emperor' && (
                      <div className="text-xs text-[#E2C896] space-y-0.5" data-testid="combat-v12-four-poles-mechanic">
                        <div>
                          四极镇压 · {state.combat.bossPhaseState.currentPhaseIndex === 1
                            ? ((state.combat.bossPhaseState.mechElapsedSec ?? 0) % 12 < 6 ? '法则压制生效，输出受压制' : '压制间歇，趁隙出手')
                            : state.combat.bossPhaseState.currentPhaseIndex === 2
                              ? (state.combat.bossPhaseState.shieldHp > 0 ? '天柱护界：护盾与减伤生效' : '护盾已破，护界减伤仍生效')
                              : '法则崩解：护界减伤解除，镇压降幅减半'}
                        </div>
                        <div>阶段 {state.combat.bossPhaseState.currentPhaseIndex} / 3</div>
                      </div>
                    )}
                    {state.combat.bossPhaseState.shieldMaxHp > 0 &&
                      state.combat.bossPhaseState.shieldHp > 0 && (
                        <div>
                          <div className="flex justify-between text-[11px] text-[#9AC6E8] mb-0.5">
                            <span>源质护盾</span>
                            <span className="font-num">
                              {formatCompactCn(Math.round(state.combat.bossPhaseState.shieldHp))} /{' '}
                              {formatCompactCn(Math.round(state.combat.bossPhaseState.shieldMaxHp))}
                            </span>
                          </div>
                          <div className="h-1.5 bg-[#0F1218] rounded-xs overflow-hidden">
                            <div
                              className="h-full bg-[#5B8FD6] transition-transform duration-150 origin-left"
                              style={{
                                transform: `scaleX(${Math.max(
                                  0,
                                  Math.min(
                                    1,
                                    state.combat.bossPhaseState.shieldHp /
                                      Math.max(1, state.combat.bossPhaseState.shieldMaxHp)
                                  )
                                )})`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    {(state.combat.bossPhaseState.lastPhaseBanner ||
                      state.combat.bossPhaseState.lastBossSkillText) && (
                      <div className="text-[11px] text-[#D6CEBE] truncate">
                        {state.combat.bossPhaseState.lastBossSkillText ??
                          state.combat.bossPhaseState.lastPhaseBanner}
                      </div>
                    )}
                  </div>
                )}

                {(() => {
                  const c03Hud = getV12C03CombatHudSnapshot(state, activeMob);
                  if (!c03Hud) return null;
                  return (
                    <div
                      data-testid="combat-v12-c03-hud"
                      className="p-2.5 bg-[#141822] border border-[#C9A96E]/30 rounded-xs space-y-1.5 text-xs"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-semibold text-[#E2C896]">{c03Hud.title}</span>
                        {c03Hud.formalMechanismTag && (
                          <span className="text-[11px] text-[#A8A090]">
                            {c03Hud.formalMechanismTag}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                        {c03Hud.items.map((item) => (
                          <span
                            key={item.label}
                            className={
                              item.tone === 'cinnabar'
                                ? 'text-[#E07A68] font-medium'
                                : item.tone === 'jade'
                                  ? 'text-[#6CC48F] font-medium'
                                  : item.tone === 'blue'
                                    ? 'text-[#9AC6E8] font-medium'
                                    : 'text-[#E2C896]'
                            }
                          >
                            {item.label}：{item.value}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {(() => {
                  const c04Hud = getV12C04CombatHudSnapshot(state, activeMob);
                  if (!c04Hud) return null;
                  return (
                    <div
                      data-testid="combat-v12-c04-hud"
                      className="p-2.5 bg-[#141822] border border-[#C9A96E]/30 rounded-xs space-y-1.5 text-xs"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-semibold text-[#E2C896]">{c04Hud.title}</span>
                        {c04Hud.formalMechanismTag && (
                          <span className="text-[11px] text-[#A8A090]">
                            {c04Hud.formalMechanismTag}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                        {c04Hud.items.map((item) => (
                          <span
                            key={item.label}
                            className={
                              item.tone === 'cinnabar'
                                ? 'text-[#E07A68] font-medium'
                                : item.tone === 'jade'
                                  ? 'text-[#6CC48F] font-medium'
                                  : item.tone === 'blue'
                                    ? 'text-[#9AC6E8] font-medium'
                                    : 'text-[#E2C896]'
                            }
                          >
                            {item.label}：{item.value}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {(() => {
                  const c05Hud = getV12C05CombatHudSnapshot(state, activeMob);
                  if (!c05Hud) return null;
                  return (
                    <div
                      data-testid="combat-v12-c05-hud"
                      className="p-2.5 bg-[#141822] border border-[#C9A96E]/30 rounded-xs space-y-1.5 text-xs"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="font-semibold text-[#E2C896]">{c05Hud.title}</span>
                        {c05Hud.formalMechanismTag && (
                          <span className="text-[11px] text-[#A8A090]">
                            {c05Hud.formalMechanismTag}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                        {c05Hud.items.map((item) => (
                          <span
                            key={item.label}
                            className={
                              item.tone === 'cinnabar'
                                ? 'text-[#E07A68] font-medium'
                                : item.tone === 'jade'
                                  ? 'text-[#6CC48F] font-medium'
                                  : item.tone === 'blue'
                                    ? 'text-[#9AC6E8] font-medium'
                                    : 'text-[#E2C896]'
                            }
                          >
                            {item.label}：{item.value}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#E07A68]">
                      {state.combat.respawnTimer > 0 ? '搜寻下一目标中...' : '敌方气血'}
                    </span>
                    <span className="font-num">
                      {formatCompactCn(Math.round(state.combat.monsterHp))} / {formatCompactCn(activeMob.hp)}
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
                  <span>攻 {formatCompactCn(activeMob.atk)}</span>
                  <span>防 {formatCompactCn(activeMob.def)}</span>
                  <span>经验 +{formatCompactCn(activeMob.xpReward)}</span>
                  <span>修为 +{formatCompactCn(activeMob.cultivationReward)}</span>
                </div>
                {state.devModeUnlocked &&
                  (activeMob.ignoreDefRate ||
                    activeMob.ignoreDodgeRate ||
                    activeMob.critDmgReduction) && (
                    <div
                      data-testid="active-mob-dev-hidden-stats"
                      className="text-[11px] font-num text-[#D3A6D8]"
                    >
                      [开发透视] 无视防 {((activeMob.ignoreDefRate ?? 0) * 100).toFixed(0)}% · 无视闪{' '}
                      {((activeMob.ignoreDodgeRate ?? 0) * 100).toFixed(0)}% · 暴伤减免{' '}
                      {((activeMob.critDmgReduction ?? 0) * 100).toFixed(0)}%
                    </div>
                  )}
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

        {/* Volume 11 Live Corruption Telemetry Strip (only on V11 maps) */}
        {isV11Map(state.currentMapId) && state.aboveHeavens?.enteredAt && (() => {
          const v11Corr = state.aboveHeavens.v11Corruption;
          const v11Tier = getV11CorruptionTierInfo(v11Corr);
          const v11Resist = getV11CorruptionResistance(state);
          return (
            <div
              data-testid="combat-v11-corruption-strip"
              className="p-3 bg-[#191E28] border border-[#C9A96E]/25 rounded-xs space-y-1.5 text-xs"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-semibold text-[#E2C896]">上苍侵蚀实时监测</span>
                  <span className={`font-num font-bold ${v11Tier.colorClass}`}>
                    {v11Corr.toFixed(1)} / 100 · {v11Tier.label}
                  </span>
                  <span className="font-num text-[11px] text-[#8E8677]">
                    抗蚀 {(v11Resist * 100).toFixed(1)}% / {(V11_CORRUPTION_RESIST_CAP * 100).toFixed(0)}%
                  </span>
                </div>
                <span className="font-num text-[11px] text-[#E07A68]">
                  临界撤离线 {V11_CORRUPTION_CRITICAL_THRESHOLD}
                </span>
              </div>
              <div className="relative h-1.5 bg-[#0F1218] rounded-xs overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${Math.min(100, Math.max(0, v11Corr))}%`,
                    backgroundColor: v11Corr >= 60 ? '#E07A68' : v11Corr >= 40 ? '#E0A96D' : '#67B996',
                  }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-[#F5EFE3]/80"
                  style={{ left: `${V11_CORRUPTION_CRITICAL_THRESHOLD}%` }}
                />
              </div>
            </div>
          );
        })()}

        {/* Volume 12 Live Corruption & Mechanism Telemetry Strip (only on V12 maps) */}
        {isV12Map(state.currentMapId) && state.volume12?.enteredAt && (() => {
          const v12Corr = Number(state.volume12.v12Corruption) || 0;
          const v12Resist = getV12CorruptionResistance(state);
          const envEval = evaluateV12CorruptionEnvMultiplier(state, state.currentMapId);
          const activeMonId =
            state.combat.activeMonsterId ??
            (state.activity.type === 'combat' ? state.activity.monsterId : undefined);
          const activeMon = activeMonId ? getDisplayMonster(state, activeMonId) : undefined;
          const mechFactor = activeMon ? evaluateV12CombatMechFactor(state, activeMon) : null;
          return (
            <div
              data-testid="combat-v12-corruption-strip"
              className="p-3 bg-[#191B26] border border-[#9B8AD4]/30 rounded-xs space-y-1.5 text-xs"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-semibold text-[#C8BEE8]">十二卷高原侵蚀与机制监测</span>
                  <span className={`font-num font-bold ${v12Corr >= 80 ? 'text-[#E07A68]' : v12Corr >= 50 ? 'text-[#E0A96D]' : 'text-[#67B996]'}`}>
                    {v12Corr.toFixed(1)} / 100
                  </span>
                  <span className="font-num text-[11px] text-[#9FD6B9]">
                    抗蚀 {(v12Resist * 100).toFixed(0)}% / {(V12_CORRUPTION_RESIST_CAP * 100).toFixed(0)}%
                  </span>
                  <span className="font-num text-[11px] text-[#E2C896]">
                    环境乘区 {envEval.finalEnvMult.toFixed(2)}×
                  </span>
                  {mechFactor && (
                    <span className="font-num text-[11px] text-[#A8A090]">
                      η_mech 攻 {mechFactor.offenseMult.toFixed(2)}× / 承伤 {mechFactor.defenseTakenMult.toFixed(2)}×
                    </span>
                  )}
                </div>
                {onOpenVolume12 && (
                  <button
                    type="button"
                    data-testid="combat-open-v12-terminal"
                    onClick={onOpenVolume12}
                    className="text-[11px] text-[#C9A96E] hover:underline cursor-pointer"
                  >
                    前往高原终端净蚀
                  </button>
                )}
              </div>
              <div className="relative h-1.5 bg-[#0F1218] rounded-xs overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${Math.min(100, Math.max(0, v12Corr))}%`,
                    backgroundColor: v12Corr >= 80 ? '#E07A68' : v12Corr >= 50 ? '#E0A96D' : '#9B8AD4',
                  }}
                />
              </div>
            </div>
          );
        })()}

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

      {/* Stage 6: Combat Styles, Presets & Auto-Combat Strategy Workbench */}
      <section
        data-testid="combat-style-strategy-panel"
        className="p-5 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
              战斗流派与自动策略体系 · 当前：{activeStyle.name}
            </h2>
            <p className="text-[11px] text-[#9A9386] mt-0.5">
              五大流派各有独立机制、优势与克制短板，可自由组合技能优先级、目标策略与多套方案预设。
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowStrategyDrawer((v) => !v)}
            className="px-3 py-1 text-xs border border-[#E8E2D5]/15 text-[#BDB5A5] hover:text-[#F5EFE3] rounded-xs cursor-pointer"
          >
            {showStrategyDrawer ? '收起策略配置' : '展开策略配置'}
          </button>
        </div>

        {/* Five Combat Styles Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {COMBAT_STYLE_LIST.map((st) => {
            const isSelected = combatBuild.activeStyleId === st.id;
            return (
              <button
                key={st.id}
                type="button"
                data-testid={`combat-style-${st.id}`}
                onClick={() => onSelectCombatStyle(st.id)}
                className={`p-3 rounded-xs border text-left transition-colors cursor-pointer space-y-1.5 ${
                  isSelected
                    ? 'bg-[#202634] border-[#C9A96E]'
                    : 'bg-[#191E28] border-[#E8E2D5]/10 hover:border-[#C9A96E]/45'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-bold text-[#F5EFE3]">{st.name}</span>
                  {isSelected && (
                    <span className="text-[10px] font-semibold text-[#E2C896]">当前启用</span>
                  )}
                </div>
                <div className="text-[11px] text-[#E2C896]">{st.subtitle}</div>
                <div className="text-[11px] text-[#7EC8A7] leading-snug">优：{st.advantageScenarios}</div>
                <div className="text-[11px] text-[#C8867A] leading-snug">短：{st.weaknessScenarios}</div>
              </button>
            );
          })}
        </div>

        {/* Live Style Telemetry Strip */}
        <div className="px-3.5 py-2.5 bg-[#12161E] border border-[#E8E2D5]/8 rounded-xs flex flex-wrap gap-x-5 gap-y-1 text-xs font-num text-[#D6CEBE]">
          <span>连击 {(stats.comboRate * 100).toFixed(0)}%</span>
          <span>剑气 +{formatCompactCn(stats.swordQiDmg)}</span>
          <span>破甲 {(stats.armorPen * 100).toFixed(0)}%</span>
          <span>斩杀 +{(stats.executeDmg * 100).toFixed(0)}%</span>
          <span>减伤 {(stats.dmgReduction * 100).toFixed(0)}%</span>
          <span>反击 +{(stats.counterDmg * 100).toFixed(0)}%</span>
          <span>移速 {stats.moveSpeed.toFixed(0)}</span>
          <span>法穿 {(stats.elementPen * 100).toFixed(0)}%</span>
          <span>法暴 {(stats.spellCrit * 100).toFixed(0)}%</span>
          <span>回蓝 +{stats.qiRegen.toFixed(1)}/s</span>
          {stats.waterAdaptBonus > 0 && (
            <span className="text-[#7EC8A7]">
              北海水域增幅 +{(stats.waterAdaptBonus * 100).toFixed(0)}%
            </span>
          )}
        </div>

        {showStrategyDrawer && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
            {/* Left: Skill Priority & Conditions */}
            <div className="p-4 bg-[#191E28] border border-[#E8E2D5]/8 rounded-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#F5EFE3]">主动技能释放顺序与条件</h3>
                <span className="text-[11px] text-[#8E8677]">按从上到下优先级施放</span>
              </div>

              {skillRules.length === 0 ? (
                <div className="text-xs text-[#706A5F] py-3">
                  当前未装配带主动招式的功法，请前往【武学功法】装配后配置优先级。
                </div>
              ) : (
                <div className="space-y-2">
                  {skillRules.map((rule, idx) => {
                    const def = TECHNIQUES[rule.techniqueId];
                    if (!def?.activeSkill) return null;
                    return (
                      <div
                        key={rule.techniqueId}
                        className="p-2.5 bg-[#141820] border border-[#E8E2D5]/10 rounded-xs flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={rule.enabled}
                            onChange={(e) =>
                              onUpdateSkillRule(rule.techniqueId, { enabled: e.target.checked })
                            }
                            className="accent-[#C9A96E]"
                          />
                          <span className="font-num text-[#8E8677]">#{idx + 1}</span>
                          <span className="font-semibold text-[#E2C896] truncate">
                            {def.activeSkill.name}
                          </span>
                          <span className="text-[10px] font-num text-[#787266]">
                            耗气{def.activeSkill.qiCost}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <select
                            value={rule.condition}
                            onChange={(e) =>
                              onUpdateSkillRule(rule.techniqueId, {
                                condition: e.target.value as SkillCastCondition,
                              })
                            }
                            aria-label={`${def.activeSkill.name}释放条件`}
                            className="bg-[#1A1F29] border border-[#E8E2D5]/15 px-2 py-1 rounded-xs text-[11px] text-[#F5EFE3]"
                          >
                            {(Object.keys(CAST_CONDITION_LABELS) as SkillCastCondition[]).map(
                              (cond) => (
                                <option key={cond} value={cond}>
                                  {CAST_CONDITION_LABELS[cond]}
                                </option>
                              )
                            )}
                          </select>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onReorderSkillRule(rule.techniqueId, 'up')}
                            className="px-1.5 py-1 text-[11px] border border-[#E8E2D5]/15 text-[#BDB5A5] disabled:opacity-30 rounded-xs cursor-pointer"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={idx === skillRules.length - 1}
                            onClick={() => onReorderSkillRule(rule.techniqueId, 'down')}
                            className="px-1.5 py-1 text-[11px] border border-[#E8E2D5]/15 text-[#BDB5A5] disabled:opacity-30 rounded-xs cursor-pointer"
                          >
                            ↓
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right: Strategy Parameters & Build Presets */}
            <div className="space-y-3">
              <div className="p-4 bg-[#191E28] border border-[#E8E2D5]/8 rounded-xs space-y-3 text-xs">
                <h3 className="font-bold text-[#F5EFE3]">自动战斗策略参数</h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#A8A090]">
                      <span>自动回血阈值</span>
                      <span className="font-num text-[#E2C896]">
                        {Math.round(combatBuild.strategy.healThreshold * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={85}
                      step={5}
                      value={Math.round(combatBuild.strategy.healThreshold * 100)}
                      onChange={(e) =>
                        onUpdateCombatStrategy({ healThreshold: Number(e.target.value) / 100 })
                      }
                      className="w-full accent-[#C9A96E]"
                    />
                  </label>

                  <label className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#A8A090]">
                      <span>低真气停放技能</span>
                      <span className="font-num text-[#E2C896]">
                        {Math.round(combatBuild.strategy.stopSkillBelowQiPct * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      step={5}
                      value={Math.round(combatBuild.strategy.stopSkillBelowQiPct * 100)}
                      onChange={(e) =>
                        onUpdateCombatStrategy({
                          stopSkillBelowQiPct: Number(e.target.value) / 100,
                        })
                      }
                      className="w-full accent-[#C9A96E]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="flex items-center gap-1.5 text-[#D6CEBE]">
                    <span>目标优先</span>
                    <select
                      value={combatBuild.strategy.targetPriority}
                      onChange={(e) =>
                        onUpdateCombatStrategy({
                          targetPriority: e.target.value as TargetPriority,
                        })
                      }
                      className="bg-[#141820] border border-[#E8E2D5]/15 px-2 py-1 rounded-xs text-[11px] text-[#F5EFE3]"
                    >
                      <option value="normal_first">普通怪优先</option>
                      <option value="elite_first">精英怪优先</option>
                      <option value="boss_first">首领优先</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5 text-[#D6CEBE] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={combatBuild.strategy.autoChallengeBoss}
                      onChange={(e) =>
                        onUpdateCombatStrategy({ autoChallengeBoss: e.target.checked })
                      }
                      className="accent-[#C9A96E]"
                    />
                    自动挑战首领
                  </label>

                  <label className="flex items-center gap-1.5 text-[#D6CEBE] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={combatBuild.strategy.autoUseBuffPills}
                      onChange={(e) =>
                        onUpdateCombatStrategy({ autoUseBuffPills: e.target.checked })
                      }
                      className="accent-[#C9A96E]"
                    />
                    自动服增益丹
                  </label>

                  <label className="flex items-center gap-1.5 text-[#D6CEBE] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={combatBuild.strategy.autoSwitchPresetOnBoss}
                      onChange={(e) =>
                        onUpdateCombatStrategy({ autoSwitchPresetOnBoss: e.target.checked })
                      }
                      className="accent-[#C9A96E]"
                    />
                    首领战自动切方案
                  </label>
                </div>
              </div>

              {/* Build Presets Manager */}
              <div className="p-4 bg-[#191E28] border border-[#E8E2D5]/8 rounded-xs space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-[#F5EFE3]">
                    流派配装方案预设（{combatBuild.presets.length}/12）
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={presetNameInput}
                      onChange={(e) => setPresetNameInput(e.target.value)}
                      placeholder="新方案名称..."
                      className="w-28 px-2 py-1 bg-[#12161E] border border-[#E8E2D5]/15 rounded-xs text-[11px] text-[#F5EFE3]"
                    />
                    <button
                      type="button"
                      data-testid="save-combat-preset-btn"
                      onClick={() => {
                        onSaveCombatPreset(presetNameInput);
                        setPresetNameInput('');
                      }}
                      className="px-2.5 py-1 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold rounded-xs cursor-pointer whitespace-nowrap"
                    >
                      保存当前
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {combatBuild.presets.map((p) => {
                    const isActive = combatBuild.activePresetId === p.id;
                    const isCustom = p.id.startsWith('preset_custom_');
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center border rounded-xs overflow-hidden ${
                          isActive
                            ? 'border-[#C9A96E] bg-[#C9A96E]/15'
                            : 'border-[#E8E2D5]/12 bg-[#141820]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onApplyCombatPreset(p.id)}
                          className="px-2.5 py-1 text-[11px] text-[#F5EFE3] hover:text-[#E2C896] cursor-pointer"
                        >
                          {p.name}
                          <span className="ml-1 text-[10px] text-[#8E8677]">
                            ({COMBAT_STYLES[p.styleId]?.name})
                          </span>
                        </button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteCombatPreset(p.id)}
                            aria-label={`删除方案 ${p.name}`}
                            className="px-1.5 py-1 text-[11px] text-[#C87E72] hover:bg-[#B84A39]/25 cursor-pointer border-l border-[#E8E2D5]/10"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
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
            const avail = checkBossAvailability(state, mob);
            return (
              <div
                key={mob.id}
                className={`p-3.5 rounded-xs border flex flex-col justify-between gap-2.5 ${
                  isTarget
                    ? 'bg-[#211A1A] border-[#B84A39]'
                    : !avail.available
                      ? 'bg-[#14171F] border-[#E8E2D5]/6 opacity-80'
                      : 'bg-[#1A1F29] border-[#E8E2D5]/8'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-1.5 min-w-0">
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
                          ? mob.isSpecialBoss
                            ? '特殊首领'
                            : '首领'
                          : mob.tier === 'elite'
                            ? '精英'
                            : mob.tier === 'treasure'
                              ? '珍宝'
                              : '普通'}
                      </span>
                      {mob.bossRealmLabel && (
                        <span className="text-[10px] px-1 py-0.2 bg-[#26171A] border border-[#B84A39]/40 text-[#E08A7C] rounded-xs">
                          {mob.bossRealmLabel}
                        </span>
                      )}
                    </div>
                    <span className="font-num text-xs text-[#A8A090] shrink-0">Lv.{mob.level}</span>
                  </div>
                  <div className="text-[11px] text-[#8E8677] mt-1 font-num">
                    HP {formatCompactCn(mob.hp)} · 攻 {formatCompactCn(mob.atk)} · 防 {formatCompactCn(mob.def)}
                    {getEffectiveRespawnSec(mob) >= 60 && (
                      <span className="ml-1.5 text-[#E2C896]">
                        刷新 {Math.round(getEffectiveRespawnSec(mob) / 60)}分
                        {(state.settings.gameSpeed ?? 1) > 1
                          ? `(${state.settings.gameSpeed}X加速)`
                          : ''}
                      </span>
                    )}
                  </div>
                  {state.devModeUnlocked &&
                    (mob.ignoreDefRate || mob.ignoreDodgeRate || mob.critDmgReduction) && (
                      <div
                        data-testid={`combat-dev-hidden-${mob.id}`}
                        className="text-[10px] font-num text-[#D3A6D8] mt-1"
                      >
                        [开发] 穿防 {((mob.ignoreDefRate ?? 0) * 100).toFixed(0)}% · 破闪{' '}
                        {((mob.ignoreDodgeRate ?? 0) * 100).toFixed(0)}% · 减暴伤{' '}
                        {((mob.critDmgReduction ?? 0) * 100).toFixed(0)}%
                      </div>
                    )}
                  <div className="text-[11px] text-[#A8A090] mt-1">
                    掉落：{mob.drops.slice(0, 4).map((d) => getDisplayItem(state, d.itemId)?.name).join(' / ')}
                  </div>
                  {!avail.available && avail.reason && (
                    <div className="text-[11px] text-[#E07A68] mt-1">{avail.reason}</div>
                  )}
                  {(() => {
                    const pityBadges = mob.drops
                      .filter((d) => !d.noPity)
                      .map((d) => {
                        const key = getDropPityKey(mob.id, d.itemId);
                        const cnt = state.pityCounters?.[key] ?? 0;
                        if (cnt <= 0) return null;
                        const th = getDropPityThreshold(mob, d);
                        return `${getDisplayItem(state, d.itemId)?.name ?? d.itemId} 保底 ${cnt}/${th}`;
                      })
                      .filter(Boolean);
                    if (pityBadges.length === 0) return null;
                    return (
                      <div className="text-[11px] text-[#7EC8A7] mt-1 font-num">
                        {pityBadges.join(' · ')}
                      </div>
                    );
                  })()}
                </div>
                <button
                  type="button"
                  disabled={!avail.available}
                  onClick={() =>
                    onStartCombat(currentMap.id, mob.id, mob.tier !== 'boss' || !mob.respawnSec)
                  }
                  className={`w-full py-2 text-xs font-semibold rounded-xs transition-colors cursor-pointer disabled:bg-[#232833] disabled:text-[#6E685D] disabled:cursor-not-allowed ${
                    isTarget
                      ? 'bg-[#B84A39] text-[#F5EFE3]'
                      : 'bg-[#232936] hover:bg-[#C9A96E] hover:text-[#111317] text-[#E2C896]'
                  }`}
                >
                  {isTarget
                    ? '正在挂机讨伐中'
                    : !avail.available
                      ? avail.respawnRemainingSec
                        ? `冷却中 (${formatCountdownMmSs(avail.respawnRemainingSec)}${
                            (state.settings.gameSpeed ?? 1) > 1
                              ? ` · ${state.settings.gameSpeed}X`
                              : ''
                          })`
                        : '需击败前置首领'
                      : mob.tier === 'boss'
                        ? '挑战首领'
                        : '挂机讨伐'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
