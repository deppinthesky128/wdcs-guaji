import React, { useEffect, useState } from 'react';
import { MAPS } from '../game/data/maps';
import { getRealmByIndex } from '../game/data/realms';
import { TECHNIQUES } from '../game/data/techniques';
import { HISTORICAL_CLUE_MAP } from '../game/data/worldLore';
import { formatCompactCn } from '../game/format';
import {
  CODEX_GROUP_META,
  getVisibleCodexCharacters,
  REVEAL_STAGE_LABELS,
} from '../game/systems/characterRevealSystem';
import { getAvailableVisibleClues } from '../game/systems/historicalClueSystem';
import { evaluatePowerGap, getPlayerPowerTier, POWER_TIER_META } from '../game/systems/powerTierSystem';
import {
  XI_ALL_CLUE_COMPARES,
  XI_M17_MAP_ID,
  XiClueCompareId,
} from '../game/data/aboveHeavensSystemsData';
import { getVisibleEras } from '../game/systems/timelineUnlockSystem';
import { CharacterCodexGroup, GameState } from '../game/types';

interface ChronicleViewProps {
  state: GameState;
  onAcceptClue: (clueId: string) => void;
  onExploreClue: (clueId: string) => void;
  onNavigateToMap: (mapId: string) => void;
  onInteractCharacter: (characterId: string) => void;
  onCompleteProjection: (characterId: string) => void;
  onClaimInheritance: (characterId: string) => void;
  onCompareCh1Clues?: (compareId: XiClueCompareId) => void;
  initialSubTab?: SubTab;
}

type SubTab = 'codex' | 'eras' | 'clues';

const GROUP_ORDER: CharacterCodexGroup[] = [
  'known',
  'rumor',
  'mystery',
  'historical',
  'unknown_supreme',
];

export const ChronicleView: React.FC<ChronicleViewProps> = ({
  state,
  onAcceptClue,
  onExploreClue,
  onNavigateToMap,
  onInteractCharacter,
  onCompleteProjection,
  onClaimInheritance,
  onCompareCh1Clues,
  initialSubTab = 'codex',
}) => {
  const [subTab, setSubTab] = useState<SubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const visibleCharacters = getVisibleCodexCharacters(state);
  const visibleEras = getVisibleEras(state);
  const visibleClues = getAvailableVisibleClues(state);
  const playerTier = getPlayerPowerTier(state.realmIndex);
  const playerTierMeta = POWER_TIER_META[playerTier];
  const pendingCluesCount = visibleClues.filter((c) => c.canExplore).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">
            古史人物与纪元秘录
          </h1>
          <p className="text-xs text-[#A8A090] mt-1">
            天地浩瀚，越是惊世的存在越隐于岁月迷雾之后。随境界突破、区域探索与伏笔勘破，古史真容将层层揭开。
          </p>
        </div>
        <div className="text-xs text-[#A8A090] text-left sm:text-right shrink-0">
          <div>
            当前战力层级：
            <strong className="text-[#E2C896]">{playerTierMeta.name}</strong>
          </div>
          <div className="font-num mt-0.5">
            已收录人物 <strong className="text-[#F5EFE3]">{visibleCharacters.length}</strong> 位 ·
            已探伏笔 <strong className="text-[#67B996]">{state.lore.discoveredClues.length}</strong> 条
          </div>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E8E2D5]/10 pb-3">
        {(
          [
            { id: 'codex', label: `人物图鉴 (${visibleCharacters.length})` },
            {
              id: 'clues',
              label:
                pendingCluesCount > 0
                  ? `历史伏笔 (${pendingCluesCount} 处可探查)`
                  : `历史伏笔 (${state.lore.discoveredClues.length})`,
            },
            { id: 'eras', label: `纪元星图 (${state.lore.unlockedEras.length} 纪已开)` },
          ] as { id: SubTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-4 py-2 text-xs rounded-xs border transition-colors cursor-pointer whitespace-nowrap ${
              subTab === t.id
                ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                : 'bg-[#151921] text-[#BDB5A5] border-[#E8E2D5]/10 hover:border-[#C9A96E]/45 hover:text-[#F5EFE3]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* SubTab 1: Anti-Spoiler Dynamic Character Codex */}
      {subTab === 'codex' && (
        <div className="space-y-6">
          <div className="p-3.5 bg-[#151921] border border-[#C9A96E]/20 rounded-xs text-xs text-[#BDB5A5] leading-relaxed">
            图鉴仅记录你已听闻、触及或亲眼见过的存在。尚未结缘或远超当前纪元的传奇人物隐于迷雾之外，绝不提前泄露；部分至高存在在实力悬殊时亦无法探查其真实姓名与属性。
          </div>

          {GROUP_ORDER.map((groupKey) => {
            const entries = visibleCharacters.filter(
              (c) => c.stageContent.codexGroup === groupKey
            );
            if (entries.length === 0) return null;
            const meta = CODEX_GROUP_META[groupKey];

            return (
              <section key={groupKey} className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-[#E8E2D5]/8 pb-2">
                  <h2
                    className={`font-serif-title text-base font-bold ${
                      groupKey === 'unknown_supreme'
                        ? 'text-[#E07A68]'
                        : groupKey === 'historical'
                          ? 'text-[#D3A6D8]'
                          : 'text-[#E2C896]'
                    }`}
                  >
                    {meta.label}
                    <span className="ml-2 font-num text-xs font-normal text-[#8E8677]">
                      ({entries.length})
                    </span>
                  </h2>
                  <span className="text-[11px] text-[#8E8677]">{meta.description}</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                  {entries.map((profile) => {
                    const { definition: char, stageContent, currentStage } = profile;
                    const gap = evaluatePowerGap(state, char.powerTier);
                    const primaryMap = MAPS[char.primaryMapId];

                    return (
                      <div
                        key={char.id}
                        className={`p-4 rounded-xs border flex flex-col justify-between gap-3 ${
                          gap.suppressed
                            ? 'bg-[#1A1416] border-[#B84A39]/40'
                            : 'bg-[#151921] border-[#E8E2D5]/10'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                                {stageContent.displayName}
                              </h3>
                              <div className="text-xs text-[#C9A96E] mt-0.5">
                                {stageContent.title}
                              </div>
                            </div>
                            <span className="text-[11px] text-[#A8A090] shrink-0 text-right">
                              <div>{REVEAL_STAGE_LABELS[currentStage]}</div>
                              <div className="text-[10px] text-[#787266] mt-0.5">
                                {stageContent.appearanceForm}
                              </div>
                            </span>
                          </div>

                          <div className="text-xs text-[#BDB5A5] leading-relaxed">
                            {stageContent.summary}
                          </div>

                          <div className="pt-1.5 border-t border-[#E8E2D5]/6 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#8E8677]">
                            <span>
                              实力感知：
                              <strong
                                className={
                                  gap.suppressed ? 'text-[#E07A68]' : 'text-[#D6CEBE]'
                                }
                              >
                                {gap.suppressed
                                  ? '？？？【境界差距过大，无法探查】'
                                  : stageContent.powerDisplay}
                              </strong>
                            </span>
                            {primaryMap && state.unlockedMaps.includes(primaryMap.id) && (
                              <span>主要现身：{primaryMap.name}</span>
                            )}
                          </div>

                          {gap.suppressed && (
                            <div className="p-2.5 bg-[#241618] border border-[#B84A39]/35 rounded-xs text-[11px] text-[#E08A7C]">
                              威压压制：该存在位格远超当前层级，强行探查将触发神识震荡并被迫退避，当前不可交锋。
                            </div>
                          )}

                          {/* Projection Trial block */}
                          {char.projectionTrial && currentStage >= 3 && (
                            <div className="p-2.5 bg-[#191E28] border border-[#C9A96E]/25 rounded-xs space-y-1.5">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-[#E2C896]">
                                  历史投影试炼：{char.projectionTrial.title}
                                </span>
                                <span className="text-[11px] text-[#67B996]">
                                  {profile.projectionCompleted
                                    ? '已圆满通过'
                                    : `需 ${getRealmByIndex(char.projectionTrial.minRealmIndex).fullName}`}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#A8A090]">
                                {char.projectionTrial.description}
                              </p>
                            </div>
                          )}

                          {/* Full Inheritance block */}
                          {char.inheritance && currentStage >= 3 && (
                            <div className="p-2.5 bg-[#17201E] border border-[#4C9A7A]/30 rounded-xs space-y-1">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-semibold text-[#7EC8A7]">
                                  古史完整传承：{char.inheritance.title}
                                </span>
                                {char.inheritance.techniqueId &&
                                  TECHNIQUES[char.inheritance.techniqueId] && (
                                    <span className="text-[11px] text-[#D3A6D8]">
                                      功法：{TECHNIQUES[char.inheritance.techniqueId].name}
                                    </span>
                                  )}
                              </div>
                              <p className="text-[11px] text-[#A8A090]">
                                {char.inheritance.description}
                              </p>
                              {!profile.inheritanceClaimed &&
                                profile.inheritanceMissingReasons.length > 0 && (
                                  <div className="text-[11px] text-[#E08A7C]">
                                    未满足条件：{profile.inheritanceMissingReasons.join('；')}
                                  </div>
                                )}
                            </div>
                          )}
                        </div>

                        {/* Active Character Visit Side-Quest Progress */}
                        {state.lore.characterSideQuests?.[char.id] && (
                          <div className="p-2.5 bg-[#181D26] border border-[#C9A96E]/25 rounded-xs text-[11px] flex items-center justify-between gap-2">
                            <span className="text-[#E2C896]">
                              拜访支线：{state.lore.characterSideQuests[char.id].title}
                            </span>
                            <span className="font-num text-[#67B996]">
                              {state.lore.characterSideQuests[char.id].status === 'claimed'
                                ? '已圆满交付'
                                : `击杀 ${state.lore.characterSideQuests[char.id].currentKills}/${state.lore.characterSideQuests[char.id].requiredKills}`}
                            </span>
                          </div>
                        )}

                        {/* Action Bar */}
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8E2D5]/6">
                          {primaryMap && state.unlockedMaps.includes(primaryMap.id) && !gap.suppressed && (
                            <button
                              type="button"
                              onClick={() => onNavigateToMap(primaryMap.id)}
                              className="px-3 py-1.5 text-xs font-semibold rounded-xs bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] cursor-pointer whitespace-nowrap"
                            >
                              前往【{primaryMap.name}】实地拜访
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onInteractCharacter(char.id)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-xs border transition-colors cursor-pointer whitespace-nowrap ${
                              gap.suppressed
                                ? 'bg-[#26181A] hover:bg-[#B84A39] text-[#E08A7C] hover:text-[#F5EFE3] border-[#B84A39]/50'
                                : 'bg-[#1D232E] hover:bg-[#C9A96E] text-[#E2C896] hover:text-[#111317] border-[#C9A96E]/40'
                            }`}
                          >
                            {gap.suppressed ? '神识远探（高危威压）' : '远距感应气机'}
                          </button>

                          {profile.projectionAvailable && (
                            <button
                              type="button"
                              onClick={() => onCompleteProjection(char.id)}
                              className="px-3 py-1.5 text-xs font-semibold rounded-xs bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] cursor-pointer whitespace-nowrap"
                            >
                              挑战历史投影
                            </button>
                          )}

                          {char.inheritance && currentStage >= 3 && (
                            <button
                              type="button"
                              disabled={!profile.inheritanceAvailable || profile.inheritanceClaimed}
                              onClick={() => onClaimInheritance(char.id)}
                              className="px-3 py-1.5 text-xs font-semibold rounded-xs bg-[#4C9A7A] hover:bg-[#5DAE8C] disabled:bg-[#1E242D] disabled:text-[#6E685D] text-[#0D1114] cursor-pointer whitespace-nowrap"
                            >
                              {profile.inheritanceClaimed ? '已承接传承' : '承接古史传承'}
                            </button>
                          )}

                          {profile.hasFurtherMystery && (
                            <span className="ml-auto text-[11px] text-[#787266]">
                              仍有更深层真相待后续纪元揭晓
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* SubTab 2: Historical Clues & Foreshadowing */}
      {subTab === 'clues' && (
        <div className="space-y-4">
          <div className="p-3.5 bg-[#151921] border border-[#C9A96E]/20 rounded-xs text-xs text-[#BDB5A5] leading-relaxed">
            凡尘山壁上的古剑痕、铁矿深处的无名奇金、荒谷残碑的轮回古字……每一处异象都是连接更大世界的钥匙。随着新地图解锁，更多历史伏笔将浮现于此。
          </div>

          {state.aboveHeavens?.enteredAt && onCompareCh1Clues && (
            <div className="p-4 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-2.5">
              <div className="text-xs font-semibold text-[#E2C896]">
                上苍史录 · 跨区域考证拼合（追加修订·不删原证）
              </div>
              <div className="space-y-2">
                {XI_ALL_CLUE_COMPARES.map((cmp) => {
                  const done = Boolean(state.aboveHeavens?.xiVerifiedClueCompares?.includes(cmp.id));
                  const missingClues = cmp.requiredClueIds
                    .filter((cid) => !state.lore.discoveredClues.includes(cid))
                    .map((cid) => ({
                      id: cid,
                      clue: HISTORICAL_CLUE_MAP[cid],
                    }));
                  const ready = missingClues.length === 0;
                  return (
                    <div
                      key={cmp.id}
                      className="p-2.5 rounded-xs bg-[#11151C] border border-[#E8E2D5]/8 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          data-testid={`chronicle-compare-btn-${cmp.id}`}
                          disabled={done || !ready}
                          onClick={() => onCompareCh1Clues(cmp.id)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-xs bg-[#1E2532] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-45 text-[#E2C896] border border-[#C9A96E]/35 cursor-pointer"
                        >
                          {done
                            ? `已归档 · ${cmp.title}`
                            : ready
                              ? `执行考证 · ${cmp.title}`
                              : `${cmp.title}（需先收集对应记录）`}
                        </button>
                      </div>
                      {!done && !ready && missingClues.length > 0 && (
                        <div
                          data-testid={`chronicle-compare-missing-${cmp.id}`}
                          className="text-[11px] text-[#E07A68] flex flex-wrap items-center gap-1.5 leading-relaxed"
                        >
                          <span>
                            缺少记录：
                            {missingClues
                              .map(({ id, clue }) => {
                                if (!clue) return id;
                                const mapName = MAPS[clue.mapId]?.name ?? clue.mapId;
                                return `${clue.title}（${mapName}）`;
                              })
                              .join('、')}
                          </span>
                          {missingClues.map(({ id, clue }) => {
                            if (!clue || clue.mapId === XI_M17_MAP_ID) return null;
                            const mapName = MAPS[clue.mapId]?.name ?? clue.mapId;
                            return (
                              <button
                                key={id}
                                type="button"
                                data-testid={`chronicle-clue-goto-${id}`}
                                onClick={() => onNavigateToMap(clue.mapId)}
                                className="px-2 py-0.5 text-[11px] font-semibold rounded-xs bg-[#C9A96E]/18 hover:bg-[#C9A96E] hover:text-[#111317] text-[#E2C896] border border-[#C9A96E]/40 cursor-pointer whitespace-nowrap"
                              >
                                前往 · {mapName}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {visibleClues.map(({ clue, discovered, accepted, canExplore }) => {
              const mapDef = MAPS[clue.mapId];
              const reqRealm = getRealmByIndex(clue.minRealmIndex);
              const revisions = state.aboveHeavens?.xiClueRevisions?.[clue.id] ?? [];
              return (
                <div
                  key={clue.id}
                  className={`p-4 rounded-xs border flex flex-col justify-between gap-3 ${
                    discovered
                      ? 'bg-[#151C1A] border-[#4C9A7A]/35'
                      : accepted
                        ? 'bg-[#1D1824] border-[#D3A6D8]/45'
                        : 'bg-[#151921] border-[#C9A96E]/25'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                          {clue.title}
                        </h3>
                        <div className="text-[11px] text-[#A8A090] mt-0.5">
                          所在区域：{mapDef?.name ?? clue.mapId}
                          <span aria-hidden="true"> · </span>
                          需求境界：{reqRealm.fullName}
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-semibold shrink-0 ${
                          discovered
                            ? 'text-[#67B996]'
                            : accepted
                              ? 'text-[#D3A6D8]'
                              : 'text-[#E2C896]'
                        }`}
                      >
                        {discovered ? '已勘破' : accepted ? '已接取·待前往' : '待接取探查'}
                      </span>
                    </div>

                    <p className="text-xs text-[#D6CEBE] leading-relaxed">
                      {discovered ? clue.discoveryText : clue.shortHint}
                    </p>
                    {discovered && revisions.length > 0 && (
                      <div className="p-2.5 bg-[#11161D] border border-[#C9A96E]/20 rounded-xs space-y-1">
                        <div className="text-[11px] text-[#E2C896] font-semibold">
                          考证追加修订（原始记录永久留存）
                        </div>
                        {revisions.map((rev, rIdx) => (
                          <div key={`${rev.stageCode}-${rIdx}`} className="text-[11px] text-[#BDB5A5]">
                            <span className="text-[#67B996]">[{rev.stageCode}]</span> {rev.note}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E8E2D5]/8">
                    <span className="font-num text-[11px] text-[#67B996]">
                      奖励：修为 +{formatCompactCn(clue.rewardCultivationXp)} + 随机机缘
                    </span>
                    {!discovered ? (
                      accepted ? (
                        <button
                          type="button"
                          onClick={() => onNavigateToMap(clue.mapId)}
                          className="px-3.5 py-1.5 text-xs font-semibold rounded-xs bg-[#D3A6D8] hover:bg-[#E1B9E6] text-[#111317] cursor-pointer whitespace-nowrap"
                        >
                          前往【{mapDef?.name ?? '地图'}】勘察
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canExplore}
                          onClick={() => onAcceptClue(clue.id)}
                          className="px-3.5 py-1.5 text-xs font-semibold rounded-xs bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#232833] disabled:text-[#6E685D] text-[#111317] cursor-pointer whitespace-nowrap"
                        >
                          {canExplore ? '接取异象探查' : `需 ${reqRealm.majorName}`}
                        </button>
                      )
                    ) : clue.pressureCharacterId ? (
                      <button
                        type="button"
                        onClick={() => onExploreClue(clue.id)}
                        className="px-3 py-1 text-[11px] border border-[#B84A39]/45 text-[#E08A7C] hover:bg-[#B84A39]/15 rounded-xs cursor-pointer whitespace-nowrap"
                      >
                        再度感应遗迹气息
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#67B996]">已铭刻入古史</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SubTab 3: Progressive World Eras (Anti-Spoiler Timeline) */}
      {subTab === 'eras' && (
        <div className="space-y-4">
          <div className="p-3.5 bg-[#151921] border border-[#C9A96E]/20 rounded-xs text-xs text-[#BDB5A5] leading-relaxed">
            不同纪元各自保留独立修行道统与历史脉络：唯有先踏过凡尘武道、勘破乱古大荒与帝关大劫，后世更遥远的纪元星图方会在虚空尽头缓缓显现。
          </div>

          <div className="space-y-3">
            {visibleEras.map(({ era, unlocked, missingReasons }) => (
              <div
                key={era.id}
                className={`p-5 rounded-xs border space-y-2.5 ${
                  unlocked
                    ? 'bg-[#151921] border-[#C9A96E]/35'
                    : 'bg-[#12151C] border-[#E8E2D5]/10'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-[#C9A96E] tracking-wider">
                      第 {era.order} 纪元 · {unlocked ? era.worldSystemName : '未知天地体系'}
                    </div>
                    <h3 className="font-serif-title text-lg font-bold text-[#F5EFE3] mt-0.5">
                      {unlocked ? era.name : `未开启界域 · ${era.name}`}
                    </h3>
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      unlocked ? 'text-[#67B996]' : 'text-[#8E8677]'
                    }`}
                  >
                    {unlocked ? '纪元已开启' : '界壁封锁中'}
                  </span>
                </div>

                <p className="text-xs text-[#D6CEBE] leading-relaxed">
                  {unlocked ? era.description : era.veiledHint}
                </p>

                {!unlocked && missingReasons.length > 0 && (
                  <div className="pt-2 border-t border-[#E8E2D5]/8 text-xs text-[#E08A7C]">
                    开启条件：{missingReasons.join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>

          {state.lore.unlockedEras.length < 6 && (
            <div className="p-4 bg-[#11141A] border border-dashed border-[#E8E2D5]/12 rounded-xs text-center text-xs text-[#787266]">
              更遥远的纪元星图仍被混沌迷雾笼罩，待你推开眼前界壁后方见端倪……
            </div>
          )}
        </div>
      )}
    </div>
  );
};
