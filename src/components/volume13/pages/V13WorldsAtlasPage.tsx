import React, { useState } from 'react';
import {
  V13UiViewModel,
  V13HostDomainAction,
  V13AutoExploreStrategyId,
  CH1_OFFICIAL_MAPS,
  CH1_EXPLORATION_NODES,
  CH1_MAIN_QUESTS,
  CH1_SIDE_QUESTS,
  CH1_HIDDEN_EVENTS,
  CH1_REPEATABLE_EVENTS,
  CH1_REGULAR_MONSTERS,
  CH1_BOSSES,
  CH1_OPTIONAL_SPEND_SINKS,
} from '../../../game/volume13';

interface Props {
  readonly vm: V13UiViewModel;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
}

const AUTO_STRATEGIES: readonly { id: V13AutoExploreStrategyId; label: string }[] = [
  { id: 'mainline_first', label: '主线优先' },
  { id: 'resource_first', label: '道源优先' },
  { id: 'dao_first', label: '道境优先' },
  { id: 'deep_explore', label: '深度探索' },
  { id: 'free_explore', label: '自由探索' },
];

export const V13WorldsAtlasPage: React.FC<Props> = ({ vm, onDispatchAction }) => {
  const ch1 = vm.ch1Content;
  const activeMapId = ch1.activeMapId;
  const [selectedStrategy, setSelectedStrategy] = useState<V13AutoExploreStrategyId>(
    ch1.lastAutoExploreStrategy || 'mainline_first'
  );
  const [repeatCycle, setRepeatCycle] = useState(1);

  const activeMap = CH1_OFFICIAL_MAPS.find((m) => m.mapId === activeMapId) ?? CH1_OFFICIAL_MAPS[0];
  const mapNodes = CH1_EXPLORATION_NODES.filter((n) => n.mapId === activeMapId);
  const mapMainQuests = CH1_MAIN_QUESTS.filter((q) => q.mapId === activeMapId);
  const mapSideQuests = CH1_SIDE_QUESTS.filter((q) => q.mapId === activeMapId);
  const mapHiddenEvents = CH1_HIDDEN_EVENTS.filter((e) => e.mapId === activeMapId);
  const mapRepeatEvents = CH1_REPEATABLE_EVENTS.filter((e) => e.mapId === activeMapId);
  const mapMonsters = CH1_REGULAR_MONSTERS.filter((m) => m.mapId === activeMapId);
  const mapBosses = CH1_BOSSES.filter((b) => b.mapId === activeMapId);

  return (
    <div className="v13-grid" data-testid="v13-page-worlds-atlas">
      <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-atlas-authority-summary">
        <h3>第一篇「高原余烬」实战探索工作台（CONTENT-01 · OPEN）</h3>
        <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
          <div>
            全卷契约：{vm.contentContracts.length} 篇（正式地图 32 张 / 464 正式节点 + 独立隐藏地图 8 张 / 96 节点 = 560 节点） · 当前仅开放第一篇「高原余烬」（XIII-01～XIII-04）
          </div>
          <div>
            进度：探索节点 {ch1.completedNodeIds.length}/48 · 主线 {ch1.completedMainQuestIds.length}/8 · 支线 {ch1.completedSideQuestIds.length}/9 · 隐藏事件 {ch1.triggeredHiddenEventIds.length}/4 · 权限 {vm.authorityTier} · 境界 {vm.realmStage} · 道果 {vm.daoFruit}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          {CH1_OFFICIAL_MAPS.map((m) => {
            const unlocked = ch1.unlockedMapIds.includes(m.mapId);
            const doneCount = ch1.completedNodeIds.filter((id) =>
              CH1_EXPLORATION_NODES.some((n) => n.nodeId === id && n.mapId === m.mapId)
            ).length;
            const isActive = activeMapId === m.mapId;
            return (
              <button
                key={m.mapId}
                type="button"
                className="v13-btn"
                data-testid={`v13-ch1-map-tab-${m.mapId}`}
                style={{ fontWeight: isActive ? 700 : 400, opacity: unlocked ? 1 : 0.6 }}
                onClick={() =>
                  onDispatchAction({
                    type: 'CH1_SWITCH_MAP',
                    mapId: m.mapId,
                    txId: `tx_ch1_map_${m.mapId}_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                {m.mapId} {m.name} ({doneCount}/{m.nodeBudget}){unlocked ? '' : ' [未解锁]'}
              </button>
            );
          })}
        </div>

        <div style={{ fontSize: '0.82rem', opacity: 0.9, marginTop: 8 }}>
          <strong>{activeMap.mapId} · {activeMap.name}</strong>（{activeMap.subtitle}）：{activeMap.canonSummary}
        </div>
      </div>

      <div className="v13-card" data-testid="v13-ch1-nodes-panel">
        <h3>探索节点（{activeMap.mapId} · {mapNodes.length} 个）</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
          {mapNodes.map((n) => {
            const done = ch1.completedNodeIds.includes(n.nodeId);
            return (
              <div
                key={n.nodeId}
                data-testid={`v13-ch1-node-${n.nodeId}`}
                style={{
                  padding: '6px 8px',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 6,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div style={{ fontSize: '0.8rem' }}>
                  <div>
                    <strong>{n.name}</strong> [{n.category}]{n.isCoreResearchNode ? ' ★核心采样' : ''}
                  </div>
                  <div style={{ opacity: 0.8 }}>{n.summary}</div>
                </div>
                <button
                  type="button"
                  className="v13-btn"
                  disabled={done}
                  data-testid={`v13-btn-ch1-explore-${n.nodeId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH1_EXPLORE_NODE',
                      nodeId: n.nodeId,
                      txId: `tx_ch1_n_${n.nodeId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {done ? '已探索' : '探索'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="v13-card" data-testid="v13-ch1-quests-panel">
        <h3>任务与事件（{activeMap.mapId}）</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
          {mapMainQuests.map((q) => {
            const done = ch1.completedMainQuestIds.includes(q.questId);
            return (
              <div key={q.questId} style={{ fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                <div>
                  <strong>[主线] {q.title}</strong>
                  <div style={{ opacity: 0.78 }}>{q.description}</div>
                </div>
                <button
                  type="button"
                  className="v13-btn"
                  disabled={done}
                  data-testid={`v13-btn-ch1-mq-${q.questId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH1_COMPLETE_MAIN_QUEST',
                      questId: q.questId,
                      txId: `tx_ch1_mq_${q.questId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {done ? '已完成' : '完成主线'}
                </button>
              </div>
            );
          })}

          {mapSideQuests.map((sq) => {
            const done = ch1.completedSideQuestIds.includes(sq.questId);
            return (
              <div key={sq.questId} style={{ fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                <div>
                  <strong>[支线] {sq.title}</strong>（独立可选）
                </div>
                <button
                  type="button"
                  className="v13-btn"
                  disabled={done}
                  data-testid={`v13-btn-ch1-sq-${sq.questId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH1_COMPLETE_SIDE_QUEST',
                      questId: sq.questId,
                      txId: `tx_ch1_sq_${sq.questId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {done ? '已完成' : '完成支线'}
                </button>
              </div>
            );
          })}

          {mapHiddenEvents.map((he) => {
            const done = ch1.triggeredHiddenEventIds.includes(he.eventId);
            return (
              <div key={he.eventId} style={{ fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                <div>
                  <strong>[隐藏] {he.title}</strong>（不阻断 T01）
                </div>
                <button
                  type="button"
                  className="v13-btn"
                  disabled={done}
                  data-testid={`v13-btn-ch1-he-${he.eventId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH1_TRIGGER_HIDDEN_EVENT',
                      eventId: he.eventId,
                      txId: `tx_ch1_he_${he.eventId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {done ? '已触发' : '触发隐藏'}
                </button>
              </div>
            );
          })}

          {mapRepeatEvents.map((re) => (
            <div key={re.eventId} style={{ fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', gap: 6 }}>
              <div>
                <strong>[可重复] {re.title}</strong>（已执行 {ch1.repeatableEventCounts[re.eventId] ?? 0} 次）
              </div>
              <button
                type="button"
                className="v13-btn"
                data-testid={`v13-btn-ch1-re-${re.eventId}`}
                onClick={() => {
                  const cyc = repeatCycle;
                  setRepeatCycle((c) => c + 1);
                  onDispatchAction({
                    type: 'CH1_RUN_REPEATABLE_EVENT',
                    eventId: re.eventId,
                    cycleKey: `cyc_${cyc}_${Date.now()}`,
                    txId: `tx_ch1_re_${re.eventId}_${Date.now()}`,
                    timestamp: Date.now(),
                  });
                }}
              >
                执行巡查
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="v13-card" data-testid="v13-ch1-combat-panel">
        <h3>实战讨伐与章节推进（{activeMap.mapId}）</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {mapBosses.map((b) => {
            const firstCleared = vm.bossFirstClear.includes(b.bossId);
            return (
              <div
                key={b.bossId}
                style={{
                  padding: '6px 8px',
                  border: '1px solid rgba(255,215,120,0.3)',
                  borderRadius: 6,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <div style={{ fontSize: '0.8rem' }}>
                  <strong>{b.bossId} · {b.name}</strong>（{b.phases.map((p) => p.name).join(' → ')}）
                </div>
                <button
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch1-boss-${b.bossId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH1_FIGHT_TARGET',
                      targetId: b.bossId,
                      isBoss: true,
                      txId: `tx_ch1_boss_${b.bossId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {firstCleared ? '复战首领' : '挑战首领'}
                </button>
              </div>
            );
          })}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
            {mapMonsters.map((m) => (
              <button
                key={m.monsterId}
                type="button"
                className="v13-btn"
                data-testid={`v13-btn-ch1-mob-${m.monsterId}`}
                onClick={() =>
                  onDispatchAction({
                    type: 'CH1_FIGHT_TARGET',
                    targetId: m.monsterId,
                    isBoss: false,
                    txId: `tx_ch1_mob_${m.monsterId}_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                [{m.tierLabel}] {m.name}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-btn-ch1-submit-q1"
              onClick={() =>
                onDispatchAction({
                  type: 'CH1_SUBMIT_CORE_RESEARCH_Q1',
                  txId: `tx_ch1_q1_${Date.now()}`,
                  timestamp: Date.now(),
                })
              }
            >
              核心研究晋升 Q1
            </button>
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-btn-ch1-claim-dfs01"
              onClick={() =>
                onDispatchAction({
                  type: 'CH1_CLAIM_DAO_FRUIT_DF_S01',
                  txId: `tx_ch1_dfs01_${Date.now()}`,
                  timestamp: Date.now(),
                })
              }
            >
              领取 DF_S01 (+26道果)
            </button>
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-btn-ch1-breakthrough-t01"
              onClick={() =>
                onDispatchAction({
                  type: 'CH1_EXECUTE_T01_BREAKTHROUGH',
                  txId: `tx_ch1_t01_${Date.now()}`,
                  timestamp: Date.now(),
                })
              }
            >
              突破至 T01 祭道圆满
            </button>
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-btn-ch1-closure"
              onClick={() =>
                onDispatchAction({
                  type: 'CH1_COMPLETE_CLOSURE',
                  txId: `tx_ch1_closure_${Date.now()}`,
                  timestamp: Date.now(),
                })
              }
            >
              收束第一篇闭环
            </button>
          </div>
        </div>
      </div>

      <div className="v13-card" data-testid="v13-ch1-offline-panel">
        <h3>离线封顶结算（24h）与五策略自动探索</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {AUTO_STRATEGIES.map((st) => (
            <button
              key={st.id}
              type="button"
              className="v13-btn"
              data-testid={`v13-btn-ch1-strategy-${st.id}`}
              style={{ fontWeight: selectedStrategy === st.id ? 700 : 400 }}
              onClick={() => setSelectedStrategy(st.id)}
            >
              {st.label}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-ch1-offline-settle"
            onClick={() => {
              const baseTs = Math.max(Date.now(), ch1.lastOfflineSettledAt + 3_600_000);
              onDispatchAction({
                type: 'CH1_SETTLE_OFFLINE_AUTO',
                nowMs: baseTs,
                strategy: selectedStrategy,
                txId: `tx_ch1_off_${baseTs}`,
              });
            }}
          >
            结算离线/自动收益（不自动突破）
          </button>
          {CH1_OPTIONAL_SPEND_SINKS.map((sink) => (
            <button
              key={sink.sinkId}
              type="button"
              className="v13-btn"
              data-testid={`v13-btn-ch1-sink-${sink.sinkId}`}
              onClick={() =>
                onDispatchAction({
                  type: 'CH1_PURCHASE_OPTIONAL_SINK',
                  sinkId: sink.sinkId,
                  txId: `tx_ch1_sink_${sink.sinkId}_${Date.now()}`,
                  timestamp: Date.now(),
                })
              }
            >
              可选淬炼：{sink.name}
            </button>
          ))}
        </div>
        {ch1.recentLogs.length > 0 && (
          <div style={{ fontSize: '0.78rem', opacity: 0.85, marginTop: 8, maxHeight: 110, overflowY: 'auto' }}>
            {ch1.recentLogs.slice(0, 5).map((log, i) => (
              <div key={i}>· {log}</div>
            ))}
          </div>
        )}
      </div>

      {vm.contentContracts.map((c) => (
        <div key={c.stageId} className="v13-card" data-testid={`v13-chapter-card-${c.stageId}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <h3>{c.stageId} · {c.title}</h3>
            <span className={`v13-badge ${c.status === 'OPEN' ? 'v13-badge-open' : 'v13-badge-pending'}`}>
              {c.status}
            </span>
          </div>
          <div style={{ fontSize: '0.83rem', opacity: 0.85, marginTop: 6 }}>
            正式地图（{c.mapIds.length} 张）：{c.mapIds.join('、')}
          </div>
          {c.associatedHiddenMapIds.length > 0 && (
            <div style={{ fontSize: '0.8rem', opacity: 0.8, marginTop: 3 }}>
              独立隐藏地图：{c.associatedHiddenMapIds.join('、')}（PENDING_CONTENT）
            </div>
          )}
          <div style={{ fontSize: '0.78rem', opacity: 0.72, marginTop: 4 }}>
            预算：探索点 {c.explorationNodeBudget} · 主线 {c.mainQuestBudget} · 支线 {c.sideQuestBudget} · 隐藏 {c.hiddenEventBudget} · 普通怪 {c.regularMonsterBudget} · Boss {c.bossIds.length}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            <button
              type="button"
              className="v13-btn"
              data-testid={`v13-btn-enter-${c.mapIds[0]}`}
              onClick={() =>
                c.status === 'OPEN'
                  ? onDispatchAction({
                      type: 'CH1_SWITCH_MAP',
                      mapId: c.mapIds[0],
                      txId: `tx_ui_enter_${c.mapIds[0]}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  : onDispatchAction({
                      type: 'ENTER_MAP',
                      mapId: c.mapIds[0],
                      txId: `tx_ui_enter_${c.mapIds[0]}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
              }
            >
              {c.status === 'OPEN' ? `前往 ${c.mapIds[0]}` : `校验入口 ${c.mapIds[0]} (未开放)`}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
