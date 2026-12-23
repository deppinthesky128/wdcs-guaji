import React, { useState } from 'react';
import {
  CH9_HIDDEN_MAPS,
  CH9_HIDDEN_NODES_BY_MAP,
  CH9_HIDDEN_EVENTS,
  ensureCh9HiddenContentState,
  evaluateHiddenMapUnlock,
  type V13HostDomainAction,
  type V13HiddenMapId,
  type Volume13State,
} from '../../../game/volume13';

interface Props {
  v13: Volume13State;
  onDispatchAction: (action: V13HostDomainAction) => void;
}

export const V13Ch9HiddenMapsPanel: React.FC<Props> = ({ v13, onDispatchAction }) => {
  const ch9 = ensureCh9HiddenContentState(v13);
  const [selectedMapId, setSelectedMapId] = useState<V13HiddenMapId>(ch9.activeHiddenMapId ?? 'XIII-H01');
  const activeDef = CH9_HIDDEN_MAPS.find((m) => m.mapId === selectedMapId) ?? CH9_HIDDEN_MAPS[0];
  const unlockCheck = evaluateHiddenMapUnlock(v13, activeDef.mapId);
  const isEntered = ch9.unlockedHiddenMapIds.includes(activeDef.mapId);
  const mapNodes = CH9_HIDDEN_NODES_BY_MAP[activeDef.mapId];
  const doneNodes = mapNodes.filter((n) => ch9.completedHiddenNodeIds.includes(n.nodeId));
  const nextNode = mapNodes.find((n) => !ch9.completedHiddenNodeIds.includes(n.nodeId)) ?? null;
  const mapEvents = CH9_HIDDEN_EVENTS.filter((e) => e.mapId === activeDef.mapId);
  const bossCleared = ch9.clearedHiddenBossIds.includes(activeDef.bossId);
  const questCleared = ch9.completedHiddenQuestChainIds.includes(activeDef.questChainId);

  return (
    <div
      data-testid="v13-ch9-hidden-panel"
      className="mt-6 rounded-xl border border-amber-500/40 bg-slate-900/90 p-4 text-slate-100 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/80 pb-3">
        <div>
          <h3 className="text-base font-bold text-amber-300">
            八大独立隐藏秘境与三帝道意传承（XIII-H01 ～ XIII-H08）
          </h3>
          <p className="text-xs text-slate-400">
            已通关秘境 {ch9.clearedHiddenMapIds.length}/8 · 秘境节点 {ch9.completedHiddenNodeIds.length}/96 · 隐藏任务链 {ch9.completedHiddenQuestChainIds.length}/8 · 隐藏事件 {ch9.triggeredHiddenMapEventIds.length}/6
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <span data-testid="v13-ch9-rw-locked-badge" className="rounded bg-slate-800 px-2 py-1 text-amber-200 border border-amber-500/30">
            重构世界 RW01–RW06：未开放
          </span>
          <span data-testid="v13-ch9-el-blocked-badge" className="rounded bg-slate-800 px-2 py-1 text-rose-300 border border-rose-500/30">
            万古长生结局：严格封锁
          </span>
        </div>
      </div>

      {/* Three Emperor Inheritances & Primordial Research Summary */}
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        <div className="rounded border border-slate-700/70 bg-slate-800/60 p-2">
          <div className="text-slate-400">三帝道意传承</div>
          <div data-testid="v13-ch9-emperor-status" className="mt-1 font-semibold text-amber-200">
            荒:{ch9.emperorInheritances.huangCompleted ? '✓' : '○'} 叶:{ch9.emperorInheritances.yeCompleted ? '✓' : '○'} 楚:{ch9.emperorInheritances.chuCompleted ? '✓' : '○'} 共鸣:{ch9.emperorInheritances.triEmperorResonanceCompleted ? '✓' : '○'}
          </div>
        </div>
        <div className="rounded border border-slate-700/70 bg-slate-800/60 p-2">
          <div className="text-slate-400">石罐与无名考据</div>
          <div className="mt-1 font-semibold text-cyan-200">
            石罐:{ch9.primordialHiddenResearch.stoneJarSecretCompleted ? '✓' : '○'} 无名:{ch9.primordialHiddenResearch.namelessHometownCompleted ? '✓' : '○'}
          </div>
        </div>
        <div className="rounded border border-slate-700/70 bg-slate-800/60 p-2">
          <div className="text-slate-400">铜棺三世梦境</div>
          <div className="mt-1 font-semibold text-indigo-200">
            {ch9.primordialHiddenResearch.copperCoffinDreamCompleted ? '已映照（零复刻FB01）' : '未完成'}
          </div>
        </div>
        <div className="rounded border border-slate-700/70 bg-slate-800/60 p-2">
          <div className="text-slate-400">万古长生殿前置</div>
          <div data-testid="v13-ch9-longevity-prereq" className="mt-1 font-semibold text-emerald-300">
            {ch9.longevityHallPreconditionUnlocked ? '已铭刻前置成就' : '未铭刻'}
          </div>
        </div>
      </div>

      {/* 8 Hidden Map Selector Grid */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CH9_HIDDEN_MAPS.map((m) => {
          const cleared = ch9.clearedHiddenMapIds.includes(m.mapId);
          const unlocked = ch9.unlockedHiddenMapIds.includes(m.mapId);
          const selected = selectedMapId === m.mapId;
          return (
            <button
              key={m.mapId}
              type="button"
              data-testid={`v13-ch9-select-${m.mapId}`}
              onClick={() => setSelectedMapId(m.mapId)}
              className={`min-h-[44px] rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                selected
                  ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                  : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:border-slate-500'
              }`}
            >
              <div className="flex items-center justify-between font-semibold">
                <span>{m.mapId}</span>
                <span>{cleared ? '✓通关' : unlocked ? '探索中' : '待解锁'}</span>
              </div>
              <div className="mt-0.5 truncate text-[11px] text-slate-300">{m.name}</div>
            </button>
          );
        })}
      </div>

      {/* Selected Hidden Map Workbench */}
      <div className="mt-4 rounded-lg border border-slate-700 bg-slate-950/70 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-amber-200">
              {activeDef.mapId} · {activeDef.name}
            </div>
            <div className="text-xs text-slate-400">{activeDef.themeSummary}</div>
          </div>
          <div className="text-xs text-slate-300">
            节点 {doneNodes.length}/{mapNodes.length} · 试炼首领 {activeDef.bossId}（{activeDef.bossDisplayTitle}）
          </div>
        </div>

        {!unlockCheck.unlockable && (
          <div className="mt-2 rounded bg-rose-950/60 p-2 text-xs text-rose-200">
            解锁前置未满足：{unlockCheck.reasons.join('；')}
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            data-testid={`v13-ch9-enter-${activeDef.mapId}`}
            disabled={!unlockCheck.unlockable}
            onClick={() =>
              onDispatchAction({
                type: 'CH9_ENTER_HIDDEN_MAP',
                mapId: activeDef.mapId,
                txId: `tx_ui_ch9_enter_${activeDef.mapId}_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
            className="min-h-[40px] rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-40"
          >
            {isEntered ? `当前已入 ${activeDef.mapId}` : `解锁并进入 ${activeDef.mapId}`}
          </button>

          {nextNode && (
            <button
              type="button"
              data-testid={`v13-ch9-explore-next-${activeDef.mapId}`}
              disabled={!isEntered}
              onClick={() =>
                onDispatchAction({
                  type: 'CH9_EXPLORE_NODE',
                  nodeId: nextNode.nodeId,
                  txId: `tx_ui_ch9_node_${nextNode.nodeId}_${Date.now()}`,
                  timestamp: Date.now(),
                })
              }
              className="min-h-[40px] rounded bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-40"
            >
              探索下一节点 ({nextNode.nodeId})
            </button>
          )}

          {mapEvents.map((ev) => {
            const done = ch9.triggeredHiddenMapEventIds.includes(ev.eventId);
            return (
              <button
                key={ev.eventId}
                type="button"
                data-testid={`v13-ch9-he-${ev.eventId}`}
                disabled={done || !ch9.completedHiddenNodeIds.includes(ev.requiredNodeId)}
                onClick={() =>
                  onDispatchAction({
                    type: 'CH9_TRIGGER_HIDDEN_EVENT',
                    eventId: ev.eventId,
                    txId: `tx_ui_ch9_he_${ev.eventId}_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
                className="min-h-[40px] rounded bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-500 disabled:opacity-40"
              >
                {done ? `已触发 ${ev.eventId}` : `触发事件 ${ev.eventId}`}
              </button>
            );
          })}

          <button
            type="button"
            data-testid={`v13-ch9-boss-${activeDef.mapId}`}
            disabled={!isEntered || doneNodes.length < mapNodes.length}
            onClick={() =>
              onDispatchAction({
                type: 'CH9_CHALLENGE_BOSS',
                mapId: activeDef.mapId,
                txId: `tx_ui_ch9_boss_${activeDef.bossId}_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
            className="min-h-[40px] rounded bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-40"
          >
            {bossCleared ? `已击败 ${activeDef.bossId}` : `挑战 ${activeDef.bossDisplayTitle}`}
          </button>

          <button
            type="button"
            data-testid={`v13-ch9-quest-${activeDef.mapId}`}
            disabled={questCleared || !bossCleared}
            onClick={() =>
              onDispatchAction({
                type: 'CH9_COMPLETE_QUEST_CHAIN',
                mapId: activeDef.mapId,
                txId: `tx_ui_ch9_hq_${activeDef.questChainId}_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
            className="min-h-[40px] rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
          >
            {questCleared ? `已完成 ${activeDef.questChainId}` : `完成任务链 ${activeDef.questChainId}`}
          </button>
        </div>
      </div>
    </div>
  );
};