import React, { useState } from 'react';
import { RARITY_META } from '../game/data/items';
import { getRealmByIndex } from '../game/data/realms';
import { ACHIEVEMENTS, PETS, SECTS } from '../game/data/techniques';
import {
  getDisplayItem,
  getDisplayMonster,
  getModToggleLockStatus,
  getVisibleItems,
  getVisibleMonsters,
  getVisibleQuests,
  getVisibleTechniques,
  isModEnabled,
  isTechniqueActive,
  MOD_PACK_LIST,
} from '../game/systems/modSystem';
import { formatCompactCn } from '../game/format';
import { formatPetXpCompact, getPetXpBigInt, getPetXpProgressBigInt } from '../game/systems/petXpSystem';
import {
  canAcceptQuest,
  getPlayerPetMaxLevel,
  getQuestAcceptLockHint,
} from '../game/systems/questSystem';
import {
  VOLUME12_C03_SIDE_QUEST_MAP,
  getV12C03MainQuestProgressSnapshot,
} from '../game/systems/volume12Content03System';
import {
  VOLUME12_C04_SIDE_QUEST_MAP,
  getV12C04AllChapterChallengeStatuses,
  getV12C04MainQuestProgressSnapshot,
} from '../game/systems/volume12Content04System';
import { getTechniqueUpgradeCost } from '../game/systems/realmSystem';
import {
  exportEncryptedSave,
  getSaveSlotIndex,
  isValidSaveSlotId,
  SaveSlotId,
} from '../game/systems/saveSystem';
import { computePetBonuses, getUnlockedTechniqueSlots } from '../game/systems/statsSystem';
import { AutoSettings, GameState, ModPackId } from '../game/types';

interface ProgressionViewsProps {
  tab: 'techniques' | 'quests' | 'sect' | 'codex' | 'settings';
  state: GameState;
  activeSlotId?: SaveSlotId | null;
  onToggleTechnique: (id: string) => void;
  onUpgradeTechnique: (id: string) => void;
  onAcceptQuest: (id: string) => void;
  onClaimQuest: (id: string) => void;
  onGoToQuest: (id: string) => void;
  onJoinSect: (sectId: string) => void;
  onDoSectTask: () => void;
  onBuySectItem: (itemId: string) => void;
  onSelectPet: (petId: string | null) => void;
  onUpdateSettings: (patch: Partial<AutoSettings>) => void;
  onToggleModPack: (modId: ModPackId, enabled: boolean) => void;
  onRedeemCdk: (code: string) => { ok: boolean; message: string };
  onManualSave: () => { ok: boolean; message?: string } | void;
  onImportJson: (raw: string) => { ok: boolean; message: string };
  onSimulateOfflineDemo: (seconds: number) => void;
  onResetSave: () => void;
}

export const ProgressionViews: React.FC<ProgressionViewsProps> = ({
  tab,
  state,
  activeSlotId = null,
  onToggleTechnique,
  onUpgradeTechnique,
  onAcceptQuest,
  onClaimQuest,
  onGoToQuest,
  onJoinSect,
  onDoSectTask,
  onBuySectItem,
  onSelectPet,
  onUpdateSettings,
  onToggleModPack,
  onRedeemCdk,
  onManualSave,
  onImportJson,
  onSimulateOfflineDemo,
  onResetSave,
}) => {
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmImportOverwrite, setConfirmImportOverwrite] = useState(false);
  const [cdkInput, setCdkInput] = useState('');
  const [cdkFeedback, setCdkFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const activeSlotLabel =
    activeSlotId && isValidSaveSlotId(activeSlotId)
      ? `存档槽位 ${getSaveSlotIndex(activeSlotId)}`
      : '当前槽位';

  if (tab === 'techniques') {
    const maxSlots = getUnlockedTechniqueSlots(state.realmIndex);
    const equippedCount = Object.values(state.techniques).filter(
      (t) => t.equipped && isTechniqueActive(state, t.id)
    ).length;
    const allTechs = getVisibleTechniques(state);

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">武学功法与神通</h1>
            <p className="text-xs text-[#A8A090] mt-1">
              装配外功、内功、轻功与五行仙法可同时获取被动加成并在战斗中自动施展主动绝技。
            </p>
          </div>
          <div className="font-num text-xs text-[#E2C896]">
            功法运转槽位：{equippedCount} / {maxSlots} · 可用修为：{formatCompactCn(Math.floor(state.cultivationXp))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {allTechs.map((def) => {
            const owned = state.techniques[def.id];
            const rMeta = RARITY_META[def.rarity];
            const upgradeCost = owned ? getTechniqueUpgradeCost(owned.level) : 0;

            return (
              <div
                key={def.id}
                className={`p-4 rounded-xs border flex flex-col justify-between gap-3 ${
                  owned?.equipped
                    ? 'bg-[#1A2128] border-[#C9A96E]/60'
                    : 'bg-[#151921] border-[#E8E2D5]/8'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-serif-title text-base font-bold" style={{ color: rMeta.color }}>
                      {def.name}
                    </span>
                    <span className="text-xs font-num text-[#A8A090]">
                      {owned ? `第 ${owned.level} / ${def.maxLevel} 重` : '未习得'}
                    </span>
                  </div>
                  <p className="text-xs text-[#BDB5A5]">{def.description}</p>
                  {def.activeSkill && (
                    <div className="p-2.5 bg-[#12161E] rounded-xs text-xs space-y-0.5 border border-[#E8E2D5]/6">
                      <div className="text-[#E2C896] font-semibold">
                        主动绝技：{def.activeSkill.name}
                        <span className="ml-2 font-num text-[11px] text-[#8E8677]">
                          消耗 {def.activeSkill.qiCost} 内力 · CD {def.activeSkill.cooldownSec}s
                        </span>
                      </div>
                      <div className="text-[#A8A090]">{def.activeSkill.description}</div>
                    </div>
                  )}
                  <div className="text-[11px] text-[#787266]">来源：{def.unlockSource}</div>
                </div>

                {owned ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleTechnique(def.id)}
                      className={`flex-1 py-2 text-xs font-semibold rounded-xs cursor-pointer ${
                        owned.equipped
                          ? 'border border-[#C9A96E]/50 text-[#E2C896] hover:bg-[#C9A96E]/10'
                          : 'bg-[#C9A96E] text-[#111317] hover:bg-[#D8BC87]'
                      }`}
                    >
                      {owned.equipped ? '卸下功法' : '运转装配'}
                    </button>
                    <button
                      type="button"
                      disabled={owned.level >= def.maxLevel || state.cultivationXp < upgradeCost}
                      onClick={() => onUpgradeTechnique(def.id)}
                      className="flex-1 py-2 text-xs font-semibold bg-[#222834] hover:bg-[#4C9A7A] hover:text-[#0D1114] disabled:opacity-40 text-[#7EC8A7] rounded-xs cursor-pointer font-num"
                    >
                      {owned.level >= def.maxLevel
                        ? '已圆满'
                        : `参悟升级 (${formatCompactCn(upgradeCost)}修为)`}
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-[#706A5F] py-1">
                    获取对应秘籍后在【行囊仓库】研读习得。
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (tab === 'quests') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">江湖任务与破境历练</h1>
          <p className="text-xs text-[#A8A090] mt-1">
            主线任务串联起从新手村试剑、采矿锻造到最终破武入道的完整江湖脉络。
          </p>
        </div>

        <div className="space-y-3">
          {getVisibleQuests(state).map((q) => {
            const entry = state.quests[q.id];
            const canAccept = canAcceptQuest(state, q.id);
            const lockHint = !entry && !canAccept ? getQuestAcceptLockHint(state, q) : '';
            const c03MainSnap = getV12C03MainQuestProgressSnapshot(state, q.id);
            const c03SideSpec = VOLUME12_C03_SIDE_QUEST_MAP[q.id];
            const c04MainSnap = getV12C04MainQuestProgressSnapshot(state, q.id);
            const c04SideSpec = VOLUME12_C04_SIDE_QUEST_MAP[q.id];
            const typeLabel =
              q.type === 'main'
                ? '主线'
                : q.type === 'breakthrough'
                  ? '破境'
                  : q.type === 'side'
                    ? '支线'
                    : '历练';

            return (
              <div
                key={q.id}
                className="p-4 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-xs text-[#C9A96E] font-medium">[{typeLabel}]</span>
                    {c03MainSnap && (
                      <span className="text-[11px] px-1.5 py-0.5 bg-[#C9A96E]/15 text-[#E2C896] rounded-xs">
                        {c03MainSnap.chapterTitle}
                      </span>
                    )}
                    {c04MainSnap && (
                      <span className="text-[11px] px-1.5 py-0.5 bg-[#C9A96E]/15 text-[#E2C896] rounded-xs">
                        {c04MainSnap.chapterTitle}
                      </span>
                    )}
                    <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                      {q.title}
                    </h2>
                    {entry?.status === 'claimed' && (
                      <span className="text-xs text-[#67B996]">已完成</span>
                    )}
                  </div>
                  <p className="text-xs text-[#BDB5A5]">{q.description}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-num">
                    {q.objectives.map((o, i) => {
                      const cur = entry ? entry.progress[i] : 0;
                      const done = cur >= o.required;
                      return (
                        <span
                          key={o.targetId}
                          className={done ? 'text-[#67B996]' : 'text-[#A8A090]'}
                        >
                          {o.targetName}：{cur} / {o.required}
                        </span>
                      );
                    })}
                  </div>
                  {c03MainSnap && c03MainSnap.appendedTotalCount > 0 && (
                    <div
                      data-testid={`c03-main-tracker-${q.id}`}
                      className="mt-1.5 p-2 bg-[#11151C] border border-[#C9A96E]/25 rounded-xs text-[11px] space-y-1"
                    >
                      <div className="text-[#C9A96E] font-medium">
                        {c03MainSnap.chapterTitle}深化目标（外围追加 {c03MainSnap.appendedCompletedCount}/{c03MainSnap.appendedTotalCount} · 合计 {c03MainSnap.totalCompletedCount}/{c03MainSnap.totalObjectiveCount}）
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 font-num">
                        {c03MainSnap.objectives
                          .filter((o) => o.kind === 'appended')
                          .map((o) => (
                            <span
                              key={o.targetId}
                              className={
                                o.blockedStage
                                  ? 'text-[#E2C896]'
                                  : o.done
                                    ? 'text-[#67B996]'
                                    : 'text-[#A8A090]'
                              }
                            >
                              {o.targetName}：{o.current}/{o.required}
                              {o.blockedStage ? `（待 ${o.blockedStage} 激活 · 不阻塞主线）` : ''}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}
                  {c04MainSnap && c04MainSnap.appendedTotalCount > 0 && (
                    <div
                      data-testid={`c04-main-tracker-${q.id}`}
                      className="mt-1.5 p-2 bg-[#11151C] border border-[#C9A96E]/25 rounded-xs text-[11px] space-y-1"
                    >
                      <div className="text-[#C9A96E] font-medium">
                        {c04MainSnap.chapterTitle}核心深化目标（追加 {c04MainSnap.appendedCompletedCount}/{c04MainSnap.appendedTotalCount} · 合计 {c04MainSnap.totalCompletedCount}/{c04MainSnap.totalObjectiveCount} · 兼容旧档不回锁）
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 font-num">
                        {c04MainSnap.objectives
                          .filter((o) => o.kind === 'appended')
                          .map((o) => (
                            <span
                              key={o.targetId}
                              className={o.done ? 'text-[#67B996]' : 'text-[#A8A090]'}
                            >
                              {o.targetName}：{o.current}/{o.required}
                              {o.explicitAuthorityTracking ? ' [权能显性追踪]' : ''}
                            </span>
                          ))}
                      </div>
                    </div>
                  )}
                  <div className="text-[11px] text-[#8E8677]">
                    奖励：
                    {[
                      q.rewards.copper ? `${q.rewards.copper} 铜钱` : null,
                      q.rewards.xp ? `${q.rewards.xp} 经验` : null,
                      q.rewards.cultivationXp ? `${q.rewards.cultivationXp} 修为` : null,
                      q.rewards.spiritStones ? `${q.rewards.spiritStones} 灵石` : null,
                      ...(q.rewards.items ?? []).map(
                        (it) => `${getDisplayItem(state, it.itemId)?.name ?? it.itemId}×${it.count}`
                      ),
                      c03SideSpec
                        ? `遗物权益：${c03SideSpec.rewards.relicName}${
                            state.volume12?.c03Relics?.[c03SideSpec.rewards.relicId]
                              ? '（已收录外围图鉴）'
                              : entry?.status === 'claimed'
                                ? '（可于外围总览补领）'
                                : '（领奖后自动收录）'
                          }`
                        : null,
                      c04SideSpec
                        ? `遗物权益：${c04SideSpec.rewards.relicName}${
                            state.volume12?.c04Relics?.[c04SideSpec.rewards.relicId]
                              ? '（已收录核心图鉴）'
                              : entry?.status === 'claimed'
                                ? '（可于核心总览补领）'
                                : '（领奖后自动收录）'
                          }`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>

                <div className="shrink-0">
                  {entry?.status === 'completed' ? (
                    <button
                      type="button"
                      onClick={() => onClaimQuest(q.id)}
                      className="px-4 py-2 bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114] text-xs font-bold rounded-xs cursor-pointer whitespace-nowrap"
                    >
                      领取奖励
                    </button>
                  ) : entry?.status === 'active' ? (
                    <div className="flex flex-col items-start md:items-end gap-1.5">
                      <span className="text-xs text-[#E2C896]">追踪进行中</span>
                      <button
                        type="button"
                        onClick={() => onGoToQuest(q.id)}
                        aria-label={`前往：${q.title}`}
                        className="px-4 py-1.5 bg-[#1D2430] hover:bg-[#C9A96E] text-[#E2C896] hover:text-[#111317] border border-[#C9A96E]/50 text-xs font-semibold rounded-xs transition-colors cursor-pointer whitespace-nowrap"
                      >
                        前往
                      </button>
                    </div>
                  ) : entry?.status === 'claimed' ? (
                    <span className="text-xs text-[#67B996]">已领奖</span>
                  ) : canAccept ? (
                    <button
                      type="button"
                      onClick={() => onAcceptQuest(q.id)}
                      className="px-4 py-2 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
                    >
                      接取任务
                    </button>
                  ) : (
                    <span className="text-xs text-[#706A5F]">{lockHint}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {isModEnabled(state, 'perfect_zhetian') && state.volume12?.enteredAt && (
          <section
            data-testid="c04-chapter-challenges-panel"
            className="p-4 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-sm font-bold text-[#F5EFE3]">
                高原核心章节独立挑战（万帝镇守使 · 十殿亲随 · 深渊投影）
              </h2>
              <span className="text-[11px] text-[#9CA6B8]">
                不阻塞主线领奖、P6/P7 权能或 XII-22 入口 · 首领实战与战前削弱已启用
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              {getV12C04AllChapterChallengeStatuses(state).map((chg) => (
                <div
                  key={chg.config!.challengeId}
                  data-testid={`c04-quest-challenge-${chg.config!.challengeId}`}
                  className="p-3 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 font-semibold text-[#E2C896]">
                    <span>{chg.config!.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-xs bg-[#242934] text-[#BDB5A5]">
                      待 {chg.pendingStage}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#9CA6B8] font-num">
                    完成进度：{chg.defeatedTargetCount} / {chg.requiredTargetCount}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  if (tab === 'sect') {
    const mySect = state.sect.sectId ? SECTS[state.sect.sectId] : null;
    let currentRankIdx = 0;
    if (mySect) {
      mySect.ranks.forEach((r, idx) => {
        if (state.sect.contribution >= r.minContribution) currentRankIdx = idx;
      });
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">宗门与江湖势力</h1>
          <p className="text-xs text-[#A8A090] mt-1">
            拜入武林名门或修仙仙宗，获取宗门被动加持、完成门派事务并兑换珍稀秘籍与破境灵丹。
          </p>
        </div>

        {mySect && (
          <section className="p-5 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#C9A96E]">
                  已拜入宗门 · {mySect.alignment}
                </div>
                <h2 className="font-serif-title text-xl font-bold text-[#F5EFE3] mt-0.5">
                  {mySect.name}
                  <span className="ml-3 text-sm font-normal text-[#67B996]">
                    职位：{mySect.ranks[currentRankIdx].name}
                  </span>
                </h2>
                <div className="text-xs text-[#A8A090] mt-1 font-num">
                  宗门贡献：{state.sect.contribution} · 职位加成倍率 ×
                  {mySect.ranks[currentRankIdx].bonusMult}
                </div>
              </div>
              <button
                type="button"
                onClick={onDoSectTask}
                className="px-4 py-2 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] text-xs font-semibold rounded-xs cursor-pointer whitespace-nowrap"
              >
                筹办宗门事务（+{25 + state.realmIndex * 5} 贡献）
              </button>
            </div>

            <div className="pt-3 border-t border-[#E8E2D5]/8 space-y-2">
              <div className="text-xs font-semibold text-[#E2C896]">宗门藏宝阁</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {mySect.shopItems.map((si) => {
                  const def = getDisplayItem(state, si.itemId);
                  if (!def) return null;
                  const canBuy =
                    currentRankIdx >= si.reqRank && state.sect.contribution >= si.cost;
                  return (
                    <div
                      key={si.itemId}
                      className="p-3 bg-[#1A1F29] border border-[#E8E2D5]/8 rounded-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#F5EFE3] truncate">
                          {def.name}
                        </div>
                        <div className="text-[11px] text-[#8E8677]">
                          需 {mySect.ranks[si.reqRank].name}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onBuySectItem(si.itemId)}
                        className="px-3 py-1.5 text-xs bg-[#222834] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-40 text-[#E2C896] rounded-xs cursor-pointer font-num whitespace-nowrap"
                      >
                        {si.cost} 贡献
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.values(SECTS).map((sect) => {
            const isMember = state.sect.sectId === sect.id;
            const realmOk = state.realmIndex >= sect.reqRealmIndex;
            const stageOk = sect.stage !== 'immortal' || state.stage === 'immortal';
            return (
              <div
                key={sect.id}
                className="p-4 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-serif-title text-lg font-bold text-[#E2C896]">
                      {sect.name}
                    </h3>
                    <span className="text-xs text-[#A8A090]">{sect.alignment}</span>
                  </div>
                  <p className="text-xs text-[#BDB5A5]">{sect.description}</p>
                  <div className="text-[11px] text-[#67B996]">
                    门派加持：
                    {[
                      sect.passiveBonus.atkPct ? `攻击 +${Math.round(sect.passiveBonus.atkPct * 100)}%` : null,
                      sect.passiveBonus.defPct ? `防御 +${Math.round(sect.passiveBonus.defPct * 100)}%` : null,
                      sect.passiveBonus.cultivationPct
                        ? `修炼效率 +${Math.round(sect.passiveBonus.cultivationPct * 100)}%`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                  <div className="text-[11px] text-[#8E8677]">
                    入门要求：{getRealmByIndex(sect.reqRealmIndex).fullName}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isMember || !realmOk || !stageOk}
                  onClick={() => onJoinSect(sect.id)}
                  className="w-full py-2 text-xs font-semibold bg-[#222834] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-40 text-[#E2C896] border border-[#C9A96E]/25 rounded-xs cursor-pointer"
                >
                  {isMember
                    ? '当前所属宗门'
                    : !stageOk
                      ? '需破武入道后加入'
                      : !realmOk
                        ? '境界不足'
                        : state.sect.sectId
                          ? '改投此门派'
                          : '拜入宗门'}
                </button>
              </div>
            );
          })}
        </section>
      </div>
    );
  }

  if (tab === 'codex') {
    const visibleMonsters = getVisibleMonsters(state).filter((m) => !m.excludeFromTrueBodyCodex);
    const visibleItems = getVisibleItems(state);
    const totalMonsters = visibleMonsters.length;
    const discoveredMonsters = visibleMonsters.filter(
      (m) => (state.codex.monsters[m.id] ?? 0) > 0
    ).length;
    const totalItems = visibleItems.length;
    const discoveredItems = visibleItems.filter((it) => state.codex.items.includes(it.id)).length;

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">灵兽伙伴与江湖图鉴</h1>
          <p className="text-xs text-[#A8A090] mt-1">
            收服江湖奇兽与修仙灵兽助战，记录百兽图鉴、器物收藏与江湖成就。
          </p>
        </div>

        {/* Pets & Spirit Beasts */}
        <section className="p-5 bg-[#151921] border border-[#C9A96E]/20 rounded-xs space-y-3">
          <div className="flex items-baseline justify-between gap-2 flex-wrap">
            <h2 className="font-serif-title text-base font-bold text-[#E2C896]">伙伴与灵兽</h2>
            <span className="text-xs text-[#A8A090] font-num">
              当前宠物等级上限：Lv.{getPlayerPetMaxLevel(state).toLocaleString()}（跟随人物等级）
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {Object.values(PETS).map((pet) => {
              const owned = state.pets.owned[pet.id];
              const isActive = state.pets.activePetId === pet.id;
              const playerCap = getPlayerPetMaxLevel(state);
              const ownedXp = owned ? getPetXpBigInt(owned) : 0n;
              const prog = owned
                ? getPetXpProgressBigInt(owned.level, ownedXp, playerCap)
                : null;
              const scaledBonuses = computePetBonuses(
                pet,
                owned?.level ?? 1,
                owned?.stageTier ?? 1,
                `ProgressionViews:${pet.id}`
              );
              return (
                <div
                  key={pet.id}
                  className={`p-3.5 rounded-xs border space-y-2 ${
                    isActive
                      ? 'bg-[#1D232C] border-[#C9A96E]'
                      : 'bg-[#191E28] border-[#E8E2D5]/8'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-sm text-[#F5EFE3]">{pet.name}</span>
                    <span className="text-xs text-[#67B996] font-num">
                      {owned && prog ? `Lv.${owned.level} / ${prog.playerLevelCap}` : '未结缘'}
                    </span>
                  </div>
                  <p className="text-xs text-[#A8A090]">{pet.description}</p>
                  <div className="text-[11px] text-[#8E8677] font-num">
                    {owned ? `T${scaledBonuses.scales.stageTier} · ` : ''}攻 +{scaledBonuses.atk.toLocaleString()} · 防 +
                    {scaledBonuses.def.toLocaleString()} · 血 +{scaledBonuses.maxHp.toLocaleString()} · 修炼 +
                    {(scaledBonuses.cultivationPct * 100).toFixed(1)}% · 掉率 +
                    {Math.round(scaledBonuses.dropRatePct * 100)}%
                  </div>
                  {owned && prog && (
                    <div className="space-y-1.5 text-[11px] font-num">
                      <div className="text-[#7D91A8]">
                        经验 {formatPetXpCompact(prog.currentXp)} /{' '}
                        {formatPetXpCompact(prog.nextLevelRequiredXp)}
                      </div>
                      <div className="w-full h-1.5 bg-[#11151C] rounded-xs overflow-hidden">
                        <div
                          className="h-full bg-[#C9A96E]"
                          style={{ width: `${prog.progressPercent}%` }}
                        />
                      </div>
                      <div className="text-[#8E9AA8] flex flex-wrap justify-between gap-1">
                        <span>总累计 {formatPetXpCompact(prog.cumulativeTotalXp)}</span>
                        {prog.atPlayerCap ? (
                          <span className="text-[#E2C896]">
                            已达上限 · 溢出保留 {formatPetXpCompact(prog.overflowXp)}
                          </span>
                        ) : (
                          <span>还差 {formatPetXpCompact(prog.remainingToNextLevelXp)}</span>
                        )}
                      </div>
                    </div>
                  )}
                  {owned ? (
                    <button
                      type="button"
                      onClick={() => onSelectPet(isActive ? null : pet.id)}
                      className="w-full py-1.5 text-xs bg-[#C9A96E] text-[#111317] font-semibold rounded-xs cursor-pointer"
                    >
                      {isActive ? '取消出战' : '携带出战'}
                    </button>
                  ) : (
                    <div className="text-[11px] text-[#706A5F]">{pet.unlockSource}</div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Monster Bestiary */}
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
              怪物图鉴（{discoveredMonsters} / {totalMonsters}）
            </h2>
            <span className="text-xs text-[#A8A090] font-num">
              物品图鉴：{discoveredItems} / {totalItems}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 text-xs">
            {visibleMonsters.map((m) => {
              const displayMob = getDisplayMonster(state, m.id) ?? m;
              const kills = state.codex.monsters[m.id] ?? 0;
              return (
                <div
                  key={m.id}
                  className={`p-2.5 rounded-xs border ${
                    kills > 0
                      ? 'bg-[#1A1F29] border-[#C9A96E]/25 text-[#F5EFE3]'
                      : 'bg-[#12151B] border-[#E8E2D5]/5 text-[#6B655B]'
                  }`}
                >
                  <div className="font-semibold">{kills > 0 ? displayMob.name : '???'}</div>
                  <div className="font-num text-[11px] text-[#8E8677] mt-0.5">
                    {kills > 0 ? `累计击杀 ${kills}` : `Lv.${displayMob.level} 未遭遇`}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Achievements */}
        {(() => {
          const visibleAchs = ACHIEVEMENTS.filter((a) => !a.modId || isModEnabled(state, a.modId));
          const isAchDone = (a: (typeof ACHIEVEMENTS)[number]) =>
            a.modId === 'perfect_zhetian'
              ? Boolean(state.aboveHeavens?.xiCollectionAchievements?.includes(a.id))
              : state.achievements.includes(a.id);
          const doneCount = visibleAchs.filter(isAchDone).length;
          return (
            <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3">
              <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                江湖成就（{doneCount} / {visibleAchs.length}）
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleAchs.map((a) => {
                  const done = isAchDone(a);
                  return (
                    <div
                      key={a.id}
                      className={`p-3 rounded-xs border flex items-center justify-between gap-3 ${
                        done
                          ? 'bg-[#18221D] border-[#4C9A7A]/40'
                          : 'bg-[#191E28] border-[#E8E2D5]/6'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#F5EFE3]">
                          {a.title}
                          {a.modId && (
                            <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-xs bg-[#2C2418] text-[#D8B467] border border-[#D8B467]/30">
                              上苍典藏
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#8E8677]">{a.conditionText}</div>
                      </div>
                      <span
                        className={`text-xs font-semibold shrink-0 ${
                          done ? 'text-[#67B996]' : 'text-[#706A5F]'
                        }`}
                      >
                        {done
                          ? '已达成'
                          : a.rewardAttrPoints > 0
                            ? `+${a.rewardAttrPoints}属性`
                            : '典藏荣誉'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })()}
      </div>
    );
  }

  // SETTINGS & SAVE MANAGEMENT
  const handleCopyExport = () => {
    try {
      const token = exportEncryptedSave(state, Date.now());
      setImportText(token);
      setConfirmImportOverwrite(false);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(token).catch(() => {});
      }
      setStatusMsg({
        ok: true,
        text: `已从【${activeSlotLabel} · ${state.playerName}】导出加密存档码（WDCS1 防篡改格式），并尝试复制到剪贴板。`,
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        text: err instanceof Error ? err.message : '导出存档失败：宠物经验数据超过合法上限。',
      });
    }
  };

  const handleImportSubmit = () => {
    if (!importText.trim()) {
      setStatusMsg({ ok: false, text: '请先粘贴 WDCS1 加密存档码后再导入。' });
      return;
    }
    if (!confirmImportOverwrite) {
      setConfirmImportOverwrite(true);
      return;
    }
    setConfirmImportOverwrite(false);
    const res = onImportJson(importText);
    setStatusMsg({ ok: res.ok, text: res.message });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">系统设置与本地存档</h1>
        <p className="text-xs text-[#A8A090] mt-1">
          自由管理可选 Mod 扩展包、挂机偏好与本地存档，游戏每 10 秒自动保存至本地浏览器。
        </p>
      </div>

      {/* Mod Packs Manager */}
      <section className="p-5 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
              Mod 扩展包管理
            </h2>
            <p className="text-xs text-[#A8A090] mt-0.5">
              本游戏默认为纯粹原版《武道长生录》体验，可随时按需启停主题联动扩展包，存档完全兼容。
            </p>
          </div>
          <span className="text-[11px] text-[#787266] whitespace-nowrap">
            热切换即时生效 · 不损坏存档
          </span>
        </div>

        <div className="space-y-3">
          {MOD_PACK_LIST.map((mod) => {
            const enabled = isModEnabled(state, mod.id);
            const oppositeLock = getModToggleLockStatus(state, mod.id, !enabled);
            const isFrozenEnabled = oppositeLock.freezeStatus === 'frozen_enabled';
            const isFrozenDisabled = oppositeLock.freezeStatus === 'frozen_disabled';
            const isFrozenLocked = oppositeLock.locked && (isFrozenEnabled || isFrozenDisabled);
            return (
              <div
                key={mod.id}
                className={`p-4 rounded-xs border space-y-3 transition-colors ${
                  enabled
                    ? 'bg-[#1B212A] border-[#C9A96E]/55'
                    : 'bg-[#181C24] border-[#E8E2D5]/10'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                        {mod.name}
                      </h3>
                      <span className="text-[11px] font-num text-[#8E8677]">{mod.version}</span>
                      <span
                        className={`text-[11px] font-semibold ${
                          enabled ? 'text-[#67B996]' : 'text-[#8E8677]'
                        }`}
                      >
                        {isFrozenEnabled
                          ? '· 已锁定（Mod永久启用）'
                          : isFrozenDisabled
                            ? '· 已锁定（Mod永久关闭）'
                            : enabled
                              ? '· 已启用'
                              : '· 未启用'}
                      </span>
                    </div>
                    <p className="text-xs text-[#BDB5A5] leading-relaxed">{mod.summary}</p>
                    {isFrozenLocked && oppositeLock.reason && (
                      <p className="text-[11px] text-[#E0B976] leading-relaxed">
                        {oppositeLock.reason}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-pressed={enabled}
                    disabled={isFrozenLocked}
                    title={isFrozenLocked ? oppositeLock.reason : undefined}
                    onClick={() => onToggleModPack(mod.id, !enabled)}
                    className={`px-4 py-2 text-xs font-semibold rounded-xs border transition-colors whitespace-nowrap shrink-0 ${
                      isFrozenLocked
                        ? 'bg-[#1B1D23] border-[#E8E2D5]/15 text-[#787266] cursor-not-allowed opacity-75'
                        : enabled
                          ? 'bg-[#22191B] border-[#B84A39]/55 text-[#E08A7C] hover:bg-[#B84A39] hover:text-[#F5EFE3] cursor-pointer'
                          : 'bg-[#C9A96E] border-[#C9A96E] text-[#111317] hover:bg-[#D8BC87] cursor-pointer'
                    }`}
                  >
                    {isFrozenEnabled
                      ? '已锁定 · Mod永久启用'
                      : isFrozenDisabled
                        ? '已锁定 · Mod永久关闭'
                        : enabled
                          ? '停用 Mod 包'
                          : '启用 Mod 包'}
                  </button>
                </div>

                <ul className="space-y-1 text-xs text-[#A8A090] pl-4 list-disc">
                  {mod.highlights.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>

                <div className="pt-2 border-t border-[#E8E2D5]/8 text-[11px] text-[#7E786B]">
                  兼容性说明：{mod.compatibilityNote}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CDK Redemption Panel */}
      <section className="p-5 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-3">
        <div>
          <h2 className="font-serif-title text-base font-bold text-[#E2C896]">礼包与 CDK 兑换</h2>
          <p className="text-xs text-[#A8A090] mt-0.5">
            输入江湖礼包码领取开荒补给（单存档限领一次）。常用公开码：
            <span className="font-num text-[#D6CEBE] ml-1">WUDAO2026 · CHANGSHENG · JIANXIA888</span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={cdkInput}
            onChange={(e) => setCdkInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const res = onRedeemCdk(cdkInput);
                setCdkFeedback({ ok: res.ok, text: res.message });
                if (res.ok) setCdkInput('');
              }
            }}
            placeholder="请输入 CDK 兑换码..."
            aria-label="CDK 兑换码输入"
            className="flex-1 px-3.5 py-2 bg-[#101319] border border-[#E8E2D5]/15 focus:border-[#C9A96E] focus:outline-none text-xs text-[#F5EFE3] rounded-xs"
          />
          <button
            type="button"
            onClick={() => {
              const res = onRedeemCdk(cdkInput);
              setCdkFeedback({ ok: res.ok, text: res.message });
              if (res.ok) setCdkInput('');
            }}
            className="px-4 py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] rounded-xs cursor-pointer whitespace-nowrap"
          >
            立即兑换
          </button>
        </div>

        {cdkFeedback && (
          <div
            className={`text-xs px-3 py-2 rounded-xs border ${
              cdkFeedback.ok
                ? 'bg-[#4C9A7A]/12 border-[#4C9A7A]/40 text-[#9AD9BC]'
                : 'bg-[#B84A39]/12 border-[#B84A39]/40 text-[#E89B8E]'
            }`}
          >
            {cdkFeedback.text}
          </div>
        )}

        {state.redeemedCdks && state.redeemedCdks.length > 0 && (
          <div className="text-[11px] text-[#8E8677] font-num">
            已兑换记录：{state.redeemedCdks.join(' · ')}
          </div>
        )}
      </section>

      {/* Automation & Audio Preferences */}
      <section className="p-5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs space-y-3 text-sm">
        <h2 className="font-serif-title text-base font-bold text-[#E2C896]">挂机与音效设置</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="flex items-center justify-between p-3 bg-[#1A1F29] rounded-xs cursor-pointer">
            <span>古风音效反馈（快捷键 M）</span>
            <input
              type="checkbox"
              checked={state.settings.soundEnabled}
              onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
              className="accent-[#C9A96E]"
            />
          </label>
          <label className="flex items-center justify-between p-3 bg-[#1A1F29] rounded-xs cursor-pointer">
            <span>战斗自动释放武学绝技</span>
            <input
              type="checkbox"
              checked={state.settings.autoCastSkills}
              onChange={(e) => onUpdateSettings({ autoCastSkills: e.target.checked })}
              className="accent-[#C9A96E]"
            />
          </label>
          <label className="flex items-center justify-between p-3 bg-[#1A1F29] rounded-xs cursor-pointer">
            <span>自动出售普通品质掉落装备</span>
            <input
              type="checkbox"
              checked={state.settings.autoSellCommon}
              onChange={(e) => onUpdateSettings({ autoSellCommon: e.target.checked })}
              className="accent-[#C9A96E]"
            />
          </label>
          <label className="flex items-center justify-between p-3 bg-[#1A1F29] rounded-xs cursor-pointer">
            <span>稀有装备掉落日志提醒</span>
            <input
              type="checkbox"
              checked={state.settings.rareDropAlert}
              onChange={(e) => onUpdateSettings({ rareDropAlert: e.target.checked })}
              className="accent-[#C9A96E]"
            />
          </label>
        </div>
      </section>

      {/* Save / Export / Import */}
      <section className="p-5 bg-[#151921] border border-[#C9A96E]/20 rounded-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
              存档与离线结算 · {activeSlotLabel}
            </h2>
            <p className="text-[11px] text-[#8E8677] mt-0.5 font-num">
              当前角色：{state.playerName} · saveId={state.saveId.slice(0, 14)}（仅影响当前槽位，其他槽位严格隔离）
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const res = onManualSave();
                if (res && !res.ok) {
                  setStatusMsg({ ok: false, text: res.message ?? '保存被安全保护机制拦截或失败。' });
                } else {
                  setStatusMsg({
                    ok: true,
                    text: res?.message ?? `已立即加密保存【${activeSlotLabel}】进度。`,
                  });
                }
              }}
              className="px-3.5 py-1.5 text-xs bg-[#C9A96E] text-[#111317] font-semibold rounded-xs cursor-pointer"
            >
              立即保存
            </button>
            <button
              type="button"
              onClick={handleCopyExport}
              className="px-3.5 py-1.5 text-xs border border-[#C9A96E]/40 text-[#E2C896] rounded-xs cursor-pointer"
            >
              导出{activeSlotLabel}存档
            </button>
            {state.offlineDemoUnlocked && (
              <button
                type="button"
                onClick={() => onSimulateOfflineDemo(3600)}
                className="px-3.5 py-1.5 text-xs border border-[#4C9A7A]/50 text-[#7EC8A7] rounded-xs cursor-pointer"
              >
                体验 1 小时闭关速演
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="save-json-area" className="block text-xs text-[#A8A090]">
            加密存档导入 / 导出文本区（绑定目标：{activeSlotLabel} · WDCS1 加密校验 · 防篡改）
          </label>
          <textarea
            id="save-json-area"
            rows={5}
            value={importText}
            onChange={(e) => {
              setImportText(e.target.value);
              setConfirmImportOverwrite(false);
            }}
            placeholder="点击「导出加密存档」生成防篡改密文（WDCS1. 开头），或粘贴本游戏导出的加密存档码后点击导入..."
            className="w-full p-3 bg-[#101319] border border-[#E8E2D5]/12 text-xs font-num text-[#D6CEBE] rounded-xs focus:border-[#C9A96E] focus:outline-none break-all"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {!confirmImportOverwrite ? (
              <button
                type="button"
                onClick={handleImportSubmit}
                className="px-4 py-2 text-xs bg-[#222834] hover:bg-[#4C9A7A] hover:text-[#0D1114] text-[#7EC8A7] border border-[#4C9A7A]/40 rounded-xs cursor-pointer"
              >
                导入加密存档至{activeSlotLabel}
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#E2C896]">
                  确认覆盖【{activeSlotLabel} · {state.playerName}】？（原档将先受保护快照备份）
                </span>
                <button
                  type="button"
                  onClick={handleImportSubmit}
                  className="px-3 py-1.5 text-xs bg-[#4C9A7A] text-[#0D1114] font-semibold rounded-xs cursor-pointer"
                >
                  确认导入覆盖
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmImportOverwrite(false)}
                  className="px-2.5 py-1.5 text-xs border border-[#E8E2D5]/15 text-[#A8A090] rounded-xs cursor-pointer"
                >
                  取消
                </button>
              </div>
            )}
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs text-[#C87E72] hover:underline cursor-pointer"
              >
                重置{activeSlotLabel}并重开
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#E07A68]">
                  确认重置【{activeSlotLabel}】？（不影响其他槽位）
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetSave();
                  }}
                  className="px-3 py-1 text-xs bg-[#B84A39] text-[#F5EFE3] rounded-xs cursor-pointer"
                >
                  确认重置此槽位
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 text-xs border border-[#E8E2D5]/15 text-[#A8A090] rounded-xs cursor-pointer"
                >
                  取消
                </button>
              </div>
            )}
          </div>
          {statusMsg && (
            <p
              data-testid="save-import-status"
              className={`text-xs pt-1 ${statusMsg.ok ? 'text-[#67B996]' : 'text-[#E89B8E]'}`}
            >
              {statusMsg.text}
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
