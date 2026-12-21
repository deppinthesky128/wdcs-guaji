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
  CH2_MAP_DEFINITIONS,
  CH2_EXPLORATION_NODES,
  CH2_MAIN_QUESTS,
  CH2_SIDE_QUESTS,
  CH2_HIDDEN_EVENTS,
  CH2_REPEATABLE_EVENTS,
  CH2_MONSTERS,
  CH2_BOSSES,
  CH2_OPTIONAL_SINKS,
  type V13Ch2MapId,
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
  const ch2 = vm.ch2Content;
  const [activeChapterTab, setActiveChapterTab] = useState<'ch1' | 'ch2'>(
    vm.realmStage !== 'T00' && ch1.chapterClosed ? 'ch2' : 'ch1'
  );
  const activeMapId = ch1.activeMapId;
  const ch2ActiveMapId = ch2.activeMapId;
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

  const ch2ActiveMap = CH2_MAP_DEFINITIONS.find((m) => m.mapId === ch2ActiveMapId) ?? CH2_MAP_DEFINITIONS[0];
  const ch2MapNodes = CH2_EXPLORATION_NODES.filter((n) => n.mapId === ch2ActiveMapId);
  const ch2MapMainQuests = CH2_MAIN_QUESTS.filter((q) => q.mapId === ch2ActiveMapId);
  const ch2MapSideQuests = CH2_SIDE_QUESTS.filter((q) => q.mapId === ch2ActiveMapId);
  const ch2MapHiddenEvents = CH2_HIDDEN_EVENTS.filter((e) => e.mapId === ch2ActiveMapId);
  const ch2MapRepeatEvents = CH2_REPEATABLE_EVENTS.filter((e) => e.mapId === ch2ActiveMapId);
  const ch2MapMonsters = CH2_MONSTERS.filter((m) => m.mapId === ch2ActiveMapId);
  const ch2MapBosses = CH2_BOSSES.filter((b) => b.mapId === ch2ActiveMapId);

  return (
    <div className="v13-grid" data-testid="v13-page-worlds-atlas">
      <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-atlas-chapter-switcher">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-atlas-chapter-tab-1"
              style={{ fontWeight: activeChapterTab === 'ch1' ? 700 : 400 }}
              onClick={() => setActiveChapterTab('ch1')}
            >
              第一篇「高原余烬」(XIII-01～04 · OPEN)
            </button>
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-atlas-chapter-tab-2"
              style={{ fontWeight: activeChapterTab === 'ch2' ? 700 : 400 }}
              onClick={() => setActiveChapterTab('ch2')}
            >
              第二篇「万古岁月」(XIII-05～08 · OPEN)
            </button>
          </div>
          <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>
            全卷 8 篇 · 32 正式地图 / 464 正式节点 + 8 隐藏地图 / 96 节点 = 560 节点 · CONTENT-03～08 与隐藏图仍为 PENDING_CONTENT
          </div>
        </div>
      </div>

      {activeChapterTab === 'ch2' && (
        <>
          <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-ch2-authority-summary">
            <h3>第二篇「万古岁月」实战探索工作台（CONTENT-02 · OPEN）</h3>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
              <div>
                进度：探索节点 {ch2.completedNodeIds.length}/56 · 主线 {ch2.completedMainQuestIds.length}/8 · 支线 {ch2.completedSideQuestIds.length}/10 · 隐藏事件 {ch2.triggeredHiddenEventIds.length}/5 · 权限 {vm.authorityTier} · 境界 {vm.realmStage} · 道果 {vm.daoFruit}
              </div>
              <div>
                界态：{vm.currentWorldState} · 岁月锚点 ANCHOR-01：L{vm.anchorLevels['ANCHOR-01'] ?? 0} · 岁月证明 P03：{vm.proofStates.P03 ?? 'S0'} · XIII-07三态校准：{ch2.xiii07StatesCalibrated.length}/3
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {CH2_MAP_DEFINITIONS.map((m) => {
                const unlocked = ch2.unlockedMapIds.includes(m.mapId);
                const doneCount = ch2.completedNodeIds.filter((id) =>
                  CH2_EXPLORATION_NODES.some((n) => n.nodeId === id && n.mapId === m.mapId)
                ).length;
                const isActive = ch2ActiveMapId === m.mapId;
                return (
                  <button
                    key={m.mapId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-ch2-map-tab-${m.mapId}`}
                    style={{ fontWeight: isActive ? 700 : 400, opacity: unlocked ? 1 : 0.7 }}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH2_ENTER_MAP',
                        mapId: m.mapId,
                        txId: `tx_ch2_map_${m.mapId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {m.mapId} {m.name} ({doneCount}/{m.nodeCount}){unlocked ? '' : ' [点击尝试进入]'}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }} data-testid="v13-ch2-world-state-controls">
              {(['present', 'past', 'future'] as const).map((ws) => (
                <button
                  key={ws}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch2-ws-${ws}`}
                  style={{ fontWeight: vm.currentWorldState === ws ? 700 : 400 }}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH2_SWITCH_WORLD_STATE',
                      targetWorldState: ws,
                      txId: `tx_ch2_ws_${ws}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  切换界态：{ws === 'present' ? '当世' : ws === 'past' ? '过去' : '未来'}
                </button>
              ))}
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch2-ws-recover"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH2_RECOVER_WORLD_STATE',
                    txId: `tx_ch2_ws_recover_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                异常安全归返当世
              </button>
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch2-nodes-panel">
            <h3>第二篇探索节点（{ch2ActiveMap.mapId} · {ch2MapNodes.length} 个）</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
              {ch2MapNodes.map((n) => {
                const done = ch2.completedNodeIds.includes(n.nodeId);
                return (
                  <div
                    key={n.nodeId}
                    data-testid={`v13-ch2-node-${n.nodeId}`}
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
                        <strong>{n.name}</strong> [{n.category}/{n.requiredWorldState}]{n.onlineOnly ? ' ★在线' : ''}
                      </div>
                      <div style={{ opacity: 0.8 }}>{n.summary}</div>
                    </div>
                    <button
                      type="button"
                      className="v13-btn"
                      data-testid={`v13-btn-ch2-explore-${n.nodeId}`}
                      disabled={done}
                      onClick={() =>
                        onDispatchAction({
                          type: 'CH2_EXPLORE_NODE',
                          nodeId: n.nodeId,
                          txId: `tx_ch2_node_${n.nodeId}_${Date.now()}`,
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

          <div className="v13-card" data-testid="v13-ch2-quests-panel">
            <h3>第二篇主线 / 支线 / 隐藏 / 重复事件</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
              {ch2MapMainQuests.map((q) => {
                const done = ch2.completedMainQuestIds.includes(q.questId);
                return (
                  <div key={q.questId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.8rem' }}>[主线] {q.title}</span>
                    <button
                      type="button"
                      className="v13-btn"
                      data-testid={`v13-btn-ch2-mq-${q.questId}`}
                      disabled={done}
                      onClick={() =>
                        onDispatchAction({
                          type: 'CH2_COMPLETE_MAIN_QUEST',
                          questId: q.questId,
                          txId: `tx_ch2_mq_${q.questId}_${Date.now()}`,
                          timestamp: Date.now(),
                        })
                      }
                    >
                      {done ? '已完成' : '提交主线'}
                    </button>
                  </div>
                );
              })}
              {ch2MapSideQuests.map((q) => {
                const done = ch2.completedSideQuestIds.includes(q.questId);
                return (
                  <div key={q.questId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.8rem' }}>[支线] {q.title}</span>
                    <button
                      type="button"
                      className="v13-btn"
                      data-testid={`v13-btn-ch2-sq-${q.questId}`}
                      disabled={done}
                      onClick={() =>
                        onDispatchAction({
                          type: 'CH2_COMPLETE_SIDE_QUEST',
                          questId: q.questId,
                          txId: `tx_ch2_sq_${q.questId}_${Date.now()}`,
                          timestamp: Date.now(),
                        })
                      }
                    >
                      {done ? '已完成' : '完成支线'}
                    </button>
                  </div>
                );
              })}
              {ch2MapHiddenEvents.map((e) => {
                const done = ch2.triggeredHiddenEventIds.includes(e.eventId);
                return (
                  <div key={e.eventId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.8rem' }}>[隐藏] {e.title}</span>
                    <button
                      type="button"
                      className="v13-btn"
                      data-testid={`v13-btn-ch2-he-${e.eventId}`}
                      disabled={done}
                      onClick={() =>
                        onDispatchAction({
                          type: 'CH2_TRIGGER_HIDDEN_EVENT',
                          eventId: e.eventId,
                          txId: `tx_ch2_he_${e.eventId}_${Date.now()}`,
                          timestamp: Date.now(),
                        })
                      }
                    >
                      {done ? '已触发' : '触发隐藏'}
                    </button>
                  </div>
                );
              })}
              {ch2MapRepeatEvents.map((e) => (
                <div key={e.eventId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: '0.8rem' }}>[重复×{ch2.repeatableEventCounts[e.eventId] ?? 0}] {e.title}</span>
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch2-re-${e.eventId}`}
                    onClick={() => {
                      const nextCycle = repeatCycle + 1;
                      setRepeatCycle(nextCycle);
                      onDispatchAction({
                        type: 'CH2_RUN_REPEATABLE_EVENT',
                        eventId: e.eventId,
                        cycleKey: `ch2_cycle_${nextCycle}_${Date.now()}`,
                        txId: `tx_ch2_re_${e.eventId}_${nextCycle}_${Date.now()}`,
                        timestamp: Date.now(),
                      });
                    }}
                  >
                    执行采晶
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch2-combat-progression-panel">
            <h3>第二篇战斗、锚点、岁月证明 P03 与 T02 突破</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {ch2MapBosses.map((b) => {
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
                      data-testid={`v13-btn-ch2-boss-${b.bossId}`}
                      onClick={() =>
                        onDispatchAction({
                          type: 'CH2_FIGHT_TARGET',
                          targetId: b.bossId,
                          isBoss: true,
                          txId: `tx_ch2_boss_${b.bossId}_${Date.now()}`,
                          timestamp: Date.now(),
                        })
                      }
                    >
                      {firstCleared ? '复战首领' : '挑战首领'}
                    </button>
                  </div>
                );
              })}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {ch2MapMonsters.map((m) => (
                  <button
                    key={m.monsterId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch2-mob-${m.monsterId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH2_FIGHT_TARGET',
                        targetId: m.monsterId,
                        isBoss: false,
                        txId: `tx_ch2_mob_${m.monsterId}_${Date.now()}`,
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
                  data-testid="v13-btn-ch2-anchor-q2"
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH2_COMPLETE_ANCHOR_Q2',
                      txId: `tx_ch2_q2_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  铸就岁月锚点 L1 晋升 Q2
                </button>
                <button
                  type="button"
                  className="v13-btn"
                  data-testid="v13-btn-ch2-p03-s1"
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH2_ADVANCE_PROOF_P03',
                      targetState: 'S1',
                      txId: `tx_ch2_p03_s1_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  凝聚岁月证明 P03(S1)
                </button>
                <button
                  type="button"
                  className="v13-btn"
                  data-testid="v13-btn-ch2-p03-s2"
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH2_ADVANCE_PROOF_P03',
                      targetState: 'S2',
                      txId: `tx_ch2_p03_s2_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  凝实岁月证明 P03(S2)
                </button>
                <button
                  type="button"
                  className="v13-btn"
                  data-testid="v13-btn-ch2-trial-q3"
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH2_COMPLETE_TIME_TRIAL_Q3',
                      txId: `tx_ch2_q3_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  完成岁月试炼晋升 Q3
                </button>
                <button
                  type="button"
                  className="v13-btn"
                  data-testid="v13-btn-ch2-claim-dfs02"
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH2_CLAIM_DAO_FRUIT_DF_S02',
                      txId: `tx_ch2_dfs02_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  领取 DF_S02 (+26道果)
                </button>
                <button
                  type="button"
                  className="v13-btn"
                  data-testid="v13-btn-ch2-breakthrough-t02"
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH2_EXECUTE_T02_BREAKTHROUGH',
                      txId: `tx_ch2_t02_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  突破至 T02 超脱入门·前期
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                {CH2_OPTIONAL_SINKS.map((sink) => (
                  <button
                    key={sink.sinkId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch2-sink-${sink.sinkId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH2_PURCHASE_OPTIONAL_SINK',
                        sinkId: sink.sinkId,
                        txId: `tx_ch2_sink_${sink.sinkId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    可选消耗：{sink.name}
                  </button>
                ))}
                <button
                  type="button"
                  className="v13-btn"
                  data-testid="v13-btn-ch2-offline-settle"
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH2_SETTLE_OFFLINE_AUTO',
                      nowMs: Date.now() + 6 * 3_600_000,
                      strategy: selectedStrategy,
                      txId: `tx_ch2_offline_${Date.now()}`,
                    })
                  }
                >
                  模拟 6h 离线结算
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {activeChapterTab === 'ch1' && (
        <>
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
        </>
      )}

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
              onClick={() => {
                if (c.stageId === 'CONTENT-01') {
                  setActiveChapterTab('ch1');
                  onDispatchAction({
                    type: 'CH1_SWITCH_MAP',
                    mapId: c.mapIds[0],
                    txId: `tx_ui_enter_${c.mapIds[0]}_${Date.now()}`,
                    timestamp: Date.now(),
                  });
                } else if (c.stageId === 'CONTENT-02') {
                  setActiveChapterTab('ch2');
                  onDispatchAction({
                    type: 'CH2_ENTER_MAP',
                    mapId: c.mapIds[0] as V13Ch2MapId,
                    txId: `tx_ui_enter_${c.mapIds[0]}_${Date.now()}`,
                    timestamp: Date.now(),
                  });
                } else {
                  onDispatchAction({
                    type: 'ENTER_MAP',
                    mapId: c.mapIds[0],
                    txId: `tx_ui_enter_${c.mapIds[0]}_${Date.now()}`,
                    timestamp: Date.now(),
                  });
                }
              }}
            >
              {c.status === 'OPEN' ? `前往 ${c.mapIds[0]}` : `校验入口 ${c.mapIds[0]} (未开放)`}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
