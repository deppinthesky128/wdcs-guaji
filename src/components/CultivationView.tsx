import React from 'react';
import {
  ELEMENT_GENERATES,
  ELEMENT_LABELS,
  ELEMENT_OVERCOMES,
  ELEMENTS,
  getRealmByIndex,
  REALMS,
  ROOT_COUNT_META,
  ROOT_QUALITY_META,
} from '../game/data/realms';
import { formatCompactCn } from '../game/format';
import { getSpiritRootCultivationBonus } from '../game/systems/elementSystem';
import { getDisplayRealm } from '../game/systems/modSystem';
import {
  checkBreakthroughRequirements,
  resolveItemAcquisition,
} from '../game/systems/realmSystem';
import {
  checkV12R29InternalBreakthrough,
  getEffectiveRealmDisplay,
} from '../game/systems/volume12System';
import { DerivedStats, ElementType, GameState } from '../game/types';

interface CultivationViewProps {
  state: GameState;
  stats: DerivedStats;
  onStartCultivate: () => void;
  onStartImmortalBranchTrain: (mode: 'qiBreathingTrain' | 'fiveElementsTrain') => void;
  onStopCultivate: () => void;
  onAttemptBreakthrough: () => void;
  onAttemptV12R29Breakthrough?: () => void;
  onRefineRoot: (el: ElementType) => void;
  onGoToItemSource: (itemId: string) => void;
  onGoToTrialBoss: (bossId: string, mapId?: string) => void;
  onGoToExplorationMap?: (mapId: string) => void;
}

export const CultivationView: React.FC<CultivationViewProps> = ({
  state,
  stats,
  onStartCultivate,
  onStartImmortalBranchTrain,
  onStopCultivate,
  onAttemptBreakthrough,
  onAttemptV12R29Breakthrough,
  onRefineRoot,
  onGoToItemSource,
  onGoToTrialBoss,
  onGoToExplorationMap,
}) => {
  const currentRealm = getDisplayRealm(state, state.realmIndex);
  const realmDisplay = getEffectiveRealmDisplay(state);
  const v12R29Check = realmDisplay.isR29V12Active ? checkV12R29InternalBreakthrough(state) : null;
  const nextRealm =
    state.realmIndex + 1 < REALMS.length
      ? getDisplayRealm(state, state.realmIndex + 1)
      : undefined;
  const check = checkBreakthroughRequirements(state);
  const isCultivating = state.activity.type === 'cultivating';

  const cultPct = nextRealm
    ? Math.min(100, (state.cultivationXp / Math.max(1, nextRealm.breakthroughReq.cultivationXp)) * 100)
    : 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">境界修炼与五行大道</h1>
          <p className="text-xs text-[#A8A090] mt-1">
            前期打熬凡胎、突破九大武道境界；登临武道天人后可破武入道，觉醒五行灵根踏入修仙世界。
          </p>
        </div>
        <div className="text-xs text-[#67B996] font-num">
          当前修炼速度：{formatCompactCn(stats.cultivationRate)} 修为/秒（闭关 ×1.35）
        </div>
      </div>

      {/* Main Realm & Breakthrough Panel */}
      <section className="p-5 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-[#A8A090]">
              当前大阶段：{state.stage === 'immortal' ? '五行修仙界' : '凡人武侠界'}
            </div>
            <h2 className="font-serif-title text-2xl font-bold text-[#E2C896] mt-1">
              <span data-testid="cultivation-effective-realm">{realmDisplay.fullName}</span>
            </h2>
            <p className="text-xs text-[#BDB5A5] mt-1 max-w-xl">{currentRealm.description}</p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            {isCultivating ? (
              <button
                type="button"
                onClick={onStopCultivate}
                className="px-4 py-2.5 border border-[#4C9A7A]/60 text-[#7EC8A7] hover:bg-[#4C9A7A]/15 text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
              >
                停止打坐闭关
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartCultivate}
                className="px-4 py-2.5 bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
              >
                {state.stage === 'immortal' ? '开始灵气吐纳' : '开始打坐修炼'}
              </button>
            )}

            {!check.isMaxRealm && (
              <button
                type="button"
                disabled={!check.canBreakthrough}
                onClick={onAttemptBreakthrough}
                className="px-5 py-2.5 bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#232833] disabled:text-[#6E685D] text-[#111317] text-xs font-bold rounded-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                {nextRealm?.bonuses.unlocksImmortal ? '破武入道 · 觉醒灵根' : `突破至 ${check.nextRealmName}`}
              </button>
            )}

            {check.isMaxRealm && v12R29Check && !v12R29Check.isMaxInternalStage && onAttemptV12R29Breakthrough && (
              <button
                type="button"
                data-testid="cultivation-v12-r29-breakthrough-btn"
                disabled={!v12R29Check.canBreakthrough}
                onClick={onAttemptV12R29Breakthrough}
                className="px-5 py-2.5 bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#232833] disabled:text-[#6E685D] text-[#111317] text-xs font-bold rounded-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                内部蜕变至 {v12R29Check.nextTargetLabel}
              </button>
            )}
          </div>
        </div>

        {check.isMaxRealm && v12R29Check && (
          <div className="p-3.5 bg-[#10141C] border border-[#C9A96E]/25 rounded-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#C9A96E] font-semibold">
                R29 内部成长：{v12R29Check.currentLabel}（基础第30境锚点）
              </span>
              {stats.v12Breakdown && (
                <span className="font-num text-[#67B996]">
                  M_realm {stats.v12Breakdown.mRealm.toFixed(2)}× · M_gear {stats.v12Breakdown.mGear.toFixed(2)}× · M_sys {stats.v12Breakdown.mSys.toFixed(2)}× → M_panel {stats.v12Breakdown.v12Multiplier.toFixed(2)}×
                </span>
              )}
            </div>
            {v12R29Check.isMaxInternalStage ? (
              <div className="text-xs text-[#67B996]">已至 R29【祭道深耕】巅峰阶段。</div>
            ) : (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                {v12R29Check.checklist.map((c) => (
                  <li key={c.label} className="flex items-center justify-between gap-2 border-b border-[#E8E2D5]/5 py-0.5">
                    <span className="text-[#BDB5A5]">{c.label}</span>
                    <span className={`font-num ${c.met ? 'text-[#67B996]' : 'text-[#E07A68]'}`}>
                      {c.met ? '已达成' : '未达标'} · {c.currentText} / {c.requiredText}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Cultivation XP Bar */}
        {nextRealm && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#A8A090]">境界修为积累</span>
              <span className="font-num text-[#67B996]">
                {formatCompactCn(Math.floor(state.cultivationXp))} /{' '}
                {formatCompactCn(nextRealm.breakthroughReq.cultivationXp)} ({cultPct.toFixed(1)}%)
              </span>
            </div>
            <div className="h-2.5 bg-[#101319] rounded-xs overflow-hidden">
              <div
                className="h-full bg-[#4C9A7A] transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${cultPct / 100})` }}
              />
            </div>
          </div>
        )}

        {/* Breakthrough Checklist */}
        {!check.isMaxRealm && nextRealm && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#E8E2D5]/8">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#C9A96E]">
                突破至【{nextRealm.fullName}】所需条件
              </h3>
              <ul className="space-y-1.5 text-xs">
                {check.checks.map((c) => {
                  const route = c.itemId ? resolveItemAcquisition(state, c.itemId) : null;
                  return (
                    <li
                      key={c.label}
                      className="flex flex-wrap items-center justify-between gap-2 py-1 border-b border-[#E8E2D5]/5"
                    >
                      <span className="text-[#D6CEBE]">{c.label}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-num font-medium ${
                            c.met ? 'text-[#67B996]' : 'text-[#E07A68]'
                          }`}
                        >
                          {c.met ? '已达成' : '未达标'} · {c.detail}
                        </span>
                        {c.itemId && route && (
                          <button
                            type="button"
                            onClick={() => onGoToItemSource(c.itemId!)}
                            aria-label={`${c.label}：${route.label}`}
                            className={`px-2 py-0.5 text-[11px] font-medium rounded-xs border transition-colors cursor-pointer whitespace-nowrap ${
                              c.met
                                ? 'bg-[#171C24] text-[#A8A090] border-[#E8E2D5]/15 hover:text-[#E2C896] hover:border-[#C9A96E]/45'
                                : 'bg-[#1D2430] text-[#E2C896] border-[#C9A96E]/55 hover:bg-[#C9A96E] hover:text-[#111317]'
                            }`}
                          >
                            {route.label}
                          </button>
                        )}
                        {!c.met && c.bossId && (
                          <button
                            type="button"
                            onClick={() => onGoToTrialBoss(c.bossId!, c.bossMapId)}
                            aria-label={`${c.label}：前往挑战`}
                            className="px-2 py-0.5 text-[11px] font-medium rounded-xs border bg-[#2A181B] text-[#F0A498] border-[#B84A39]/60 hover:bg-[#B84A39] hover:text-[#F5EFE3] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {c.bossMapUnlocked && c.bossMapName
                              ? `前往【${c.bossMapName}】挑战首领`
                              : c.bossMapName
                                ? `查看【${c.bossMapName}】解锁条件`
                                : '前往挑战首领'}
                          </button>
                        )}
                        {!c.met && c.explorationMapId && onGoToExplorationMap && (
                          <button
                            type="button"
                            data-testid={`breakthrough-explore-${c.explorationMapId}`}
                            onClick={() => onGoToExplorationMap(c.explorationMapId!)}
                            aria-label={`${c.label}：前往探索`}
                            className="px-2 py-0.5 text-[11px] font-medium rounded-xs border bg-[#192522] text-[#7EC8A7] border-[#4C9A7A]/60 hover:bg-[#4C9A7A] hover:text-[#0D1114] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            前往【{c.explorationMapName ?? '古迹'}】探索
                          </button>
                        )}
                      </div>
                      {!c.met && c.bossCategory && (
                        <div className="w-full flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                          {c.bossCategoryMissingConfig ? (
                            <span className="text-[#E07A68] font-medium">
                              配置异常：当前模式下未找到当前境界可挑战的【{c.bossCategoryLabel ?? c.bossCategory}】首领来源。
                            </span>
                          ) : (
                            c.bossCategorySources?.map((src) => (
                              <button
                                key={`${src.mapId}:${src.bossId}`}
                                type="button"
                                data-testid={`breakthrough-boss-source-${c.bossCategory}-${src.bossId}`}
                                onClick={() => onGoToTrialBoss(src.bossId, src.mapId)}
                                className={`px-2 py-0.5 rounded-xs border transition-colors cursor-pointer whitespace-nowrap ${
                                  src.mapUnlocked
                                    ? 'bg-[#2A181B] text-[#F0A498] border-[#B84A39]/55 hover:bg-[#B84A39] hover:text-[#F5EFE3]'
                                    : 'bg-[#1D2029] text-[#A8A090] border-[#E8E2D5]/15 hover:text-[#E2C896] hover:border-[#C9A96E]/45'
                                }`}
                              >
                                {src.mapUnlocked
                                  ? `前往【${src.mapName}】挑战【${src.bossName}】`
                                  : `需解锁【${src.mapName}】挑战【${src.bossName}】`}
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#C9A96E]">破境后永久增益与解锁</h3>
              <div className="text-xs text-[#BDB5A5] space-y-1.5 leading-relaxed">
                <div className="font-num">
                  气血 +{formatCompactCn(nextRealm.bonuses.hp - currentRealm.bonuses.hp)} · 攻击 +
                  {formatCompactCn(nextRealm.bonuses.atk - currentRealm.bonuses.atk)} · 防御 +
                  {formatCompactCn(nextRealm.bonuses.def - currentRealm.bonuses.def)}
                </div>
                <div>
                  赐予自由属性点：<strong className="font-num text-[#E2C896]">+{formatCompactCn(nextRealm.bonuses.attrPoints)}</strong>
                </div>
                <div>
                  修炼效率倍率提升至 <strong className="font-num text-[#67B996]">×{formatCompactCn(nextRealm.bonuses.cultivationMult)}</strong>
                </div>
                {(nextRealm.bonuses.extraRingSlots ?? 2) > (currentRealm.bonuses.extraRingSlots ?? 2) && (
                  <div className="text-[#E2C896]">
                    解锁额外戒孔：可佩戴 {nextRealm.bonuses.extraRingSlots} 枚戒指
                  </div>
                )}
                {(nextRealm.bonuses.techniqueSlots ?? 2) > (currentRealm.bonuses.techniqueSlots ?? 2) && (
                  <div className="text-[#E2C896]">
                    解锁额外功法栏位：最多同时运转 {nextRealm.bonuses.techniqueSlots} 门功法
                  </div>
                )}
                {nextRealm.bonuses.unlocksImmortal && (
                  <div className="text-[#D3A6D8] font-semibold">
                    开启第二阶段修仙世界：检测并觉醒五行灵根、解锁修仙功法、灵石与灵雾山脉！
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Stage 7: 240h Dedicated Idle Training for 灵气吐纳 & 五行修炼 */}
      <section
        data-testid="immortal-branch-training-panel"
        className="p-5 bg-[#151921] border border-[#4C9A7A]/25 rounded-xs space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
          <div>
            <h2 className="font-serif-title text-base font-bold text-[#7EC8A7]">
              仙道专修挂机 · 灵气吐纳 &amp; 五行修炼
            </h2>
            <p className="text-xs text-[#A8A090] mt-0.5">
              专为破境【仙帝】全技能 Lv.99 设计的长期沉淀挂机：1× 速从 Lv.1 挂至 Lv.99 满级需耗时 240 小时（离线同等结算）。
            </p>
          </div>
          {state.stage !== 'immortal' && (
            <span className="text-[11px] text-[#E07A68] shrink-0">需破武入道后解锁</span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(
            [
              {
                mode: 'qiBreathingTrain' as const,
                skillId: 'qiBreathing' as const,
                title: '灵气吐纳专修',
                desc: '引周天灵气入体洗涤灵脉，稳步提升【灵气吐纳】等级并兼得修为。',
              },
              {
                mode: 'fiveElementsTrain' as const,
                skillId: 'fiveElements' as const,
                title: '五行修炼专修',
                desc: '轮转金木水火土相生大道，稳步提升【五行修炼】等级并滋养灵根。',
              },
            ] as const
          ).map((item) => {
            const prog = state.skills[item.skillId];
            const isActive =
              state.activity.type === 'cultivating' && state.activity.mode === item.mode;
            return (
              <div
                key={item.mode}
                className={`p-3.5 rounded-xs border flex flex-col justify-between gap-3 ${
                  isActive
                    ? 'bg-[#172420] border-[#4C9A7A]'
                    : 'bg-[#191E28] border-[#E8E2D5]/8'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-[#F5EFE3]">{item.title}</span>
                    <span className="font-num text-xs text-[#E2C896]">
                      Lv.{prog?.level ?? 1} / 99
                    </span>
                  </div>
                  <p className="text-xs text-[#A8A090]">{item.desc}</p>
                </div>
                <button
                  type="button"
                  disabled={state.stage !== 'immortal'}
                  data-testid={`btn-${item.mode}`}
                  onClick={() =>
                    isActive ? onStopCultivate() : onStartImmortalBranchTrain(item.mode)
                  }
                  className={`w-full py-2 text-xs font-semibold rounded-xs cursor-pointer disabled:bg-[#232833] disabled:text-[#6E685D] ${
                    isActive
                      ? 'border border-[#4C9A7A] text-[#7EC8A7] hover:bg-[#4C9A7A]/15'
                      : 'bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114]'
                  }`}
                >
                  {isActive ? '专修进行中（点击停止）' : `开启${item.title}挂机（240h满级）`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Beyond-Dao Permanent Cap-Ignoring Pill Bonuses */}
        {state.beyondDaoBonuses &&
          Object.values(state.beyondDaoBonuses).some((v) => v > 0) && (
            <div className="pt-3 border-t border-[#E8E2D5]/8 space-y-1.5">
              <div className="text-xs font-semibold text-[#FFD700]">
                【祭道之上】永久无视上限丹药加成
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] font-num text-[#E2C896]">
                {state.beyondDaoBonuses.atkPct > 0 && (
                  <span>攻击 +{(state.beyondDaoBonuses.atkPct * 100).toFixed(0)}%</span>
                )}
                {state.beyondDaoBonuses.defPct > 0 && (
                  <span>防御 +{(state.beyondDaoBonuses.defPct * 100).toFixed(0)}%</span>
                )}
                {state.beyondDaoBonuses.maxHpPct > 0 && (
                  <span>气血 +{(state.beyondDaoBonuses.maxHpPct * 100).toFixed(0)}%</span>
                )}
                {state.beyondDaoBonuses.maxQiPct > 0 && (
                  <span>灵力 +{(state.beyondDaoBonuses.maxQiPct * 100).toFixed(0)}%</span>
                )}
                {state.beyondDaoBonuses.critDmgPct > 0 && (
                  <span>暴伤 +{(state.beyondDaoBonuses.critDmgPct * 100).toFixed(0)}%</span>
                )}
                {state.beyondDaoBonuses.hitRatePct > 0 && (
                  <span>命中 +{(state.beyondDaoBonuses.hitRatePct * 100).toFixed(0)}%</span>
                )}
                {state.beyondDaoBonuses.dodgeRatePct > 0 && (
                  <span>闪避 +{(state.beyondDaoBonuses.dodgeRatePct * 100).toFixed(0)}%</span>
                )}
              </div>
            </div>
          )}
      </section>

      {/* Five Elements Spirit Root Architecture (Active in Immortal / Previewed in Mortal) */}
      <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-title text-lg font-bold text-[#F5EFE3]">五行灵根体系</h2>
            <p className="text-xs text-[#A8A090] mt-0.5">
              {state.spiritRoot.awakened
                ? `${ROOT_COUNT_META[state.spiritRoot.roots.length]?.title ?? '灵根'} · 综合灵气吸收倍率 ×${getSpiritRootCultivationBonus(state.spiritRoot)}`
                : '凡人阶段尚未开启灵根，突破「武道天人」后方可引灵觉醒。前期根骨、悟性、体魄将无缝转化为仙道底蕴。'}
            </p>
          </div>
          {state.spiritRoot.awakened && (
            <div className="font-num text-xs text-[#67B996]">
              灵石储备：{state.spiritRoot.spiritStones}
            </div>
          )}
        </div>

        {state.spiritRoot.awakened ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {state.spiritRoot.roots.map((r) => {
              const elMeta = ELEMENT_LABELS[r.element];
              const qMeta = ROOT_QUALITY_META[r.quality];
              return (
                <div
                  key={r.element}
                  className="p-3.5 bg-[#1A1F29] border border-[#E8E2D5]/10 rounded-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-serif-title text-base font-bold" style={{ color: elMeta.color }}>
                      {elMeta.name}灵根
                    </span>
                    <span className="text-xs font-semibold" style={{ color: qMeta.color }}>
                      {qMeta.name} · 纯度 {r.purity}%
                    </span>
                  </div>
                  <p className="text-xs text-[#A8A090]">{elMeta.desc}</p>
                  <div className="text-[11px] text-[#8E8677] font-num">
                    吸收 ×{qMeta.absorbMult} · 法术 ×{qMeta.spellMult} · 炼丹 ×{qMeta.alchemyMult}
                  </div>
                  <button
                    type="button"
                    disabled={state.spiritRoot.spiritStones < 10 || (r.quality === 'heavenly' && r.purity >= 100)}
                    onClick={() => onRefineRoot(r.element)}
                    className="w-full py-1.5 text-xs bg-[#222834] hover:bg-[#4C9A7A] hover:text-[#0D1114] disabled:opacity-35 text-[#7EC8A7] border border-[#4C9A7A]/40 rounded-xs cursor-pointer"
                  >
                    灵石温养提纯（消耗 10 灵石）
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {ELEMENTS.map((el) => (
              <div
                key={el}
                className="p-3 bg-[#1A1F29] border border-[#E8E2D5]/6 rounded-xs space-y-1"
              >
                <div className="text-sm font-bold" style={{ color: ELEMENT_LABELS[el].color }}>
                  {ELEMENT_LABELS[el].name}行
                </div>
                <div className="text-[11px] text-[#A8A090] leading-snug">
                  生 {ELEMENT_LABELS[ELEMENT_GENERATES[el]].name} · 克{' '}
                  {ELEMENT_LABELS[ELEMENT_OVERCOMES[el]].name}
                </div>
                <div className="text-[11px] text-[#706A5F] leading-snug">
                  {ELEMENT_LABELS[el].desc}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Extensible Realm Ladder Overview */}
      <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
        <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">武道与长生境界谱</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-xs">
          {REALMS.map((r) => {
            const passed = r.index < state.realmIndex;
            const current = r.index === state.realmIndex;
            return (
              <div
                key={r.id}
                className={`p-2.5 rounded-xs border ${
                  current
                    ? 'bg-[#221F18] border-[#C9A96E] text-[#E2C896]'
                    : passed
                      ? 'bg-[#17211D] border-[#4C9A7A]/35 text-[#7EC8A7]'
                      : 'bg-[#171B22] border-[#E8E2D5]/6 text-[#787266]'
                }`}
              >
                <div className="font-semibold">{r.fullName}</div>
                <div className="text-[10px] mt-0.5 opacity-80 font-num">
                  {r.stage === 'immortal' ? '修仙境界' : '武侠境界'} · 倍率 ×{formatCompactCn(r.bonuses.cultivationMult)}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
