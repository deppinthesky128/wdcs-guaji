import React from 'react';
import {
  Volume13State,
  V13UiViewModel,
  V13CombatHudSnapshot,
  V13HostDomainAction,
  V13AutomationConfig,
  V13RealmStage,
  V13_A02_REALM_COSTS,
  V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
  isOriginReconstructionReserveActive,
} from '../../../game/volume13';
import { V13CombatHudPanel } from '../shared/V13CombatHudPanel';
import { V13All9CostBadge } from '../shared/V13All9CostBadge';

interface Props {
  readonly vm: V13UiViewModel;
  readonly state?: Volume13State;
  readonly hostCopper?: number;
  readonly combatHud: V13CombatHudSnapshot;
  readonly automationConfig: V13AutomationConfig;
  readonly onOpenFb01Modal: () => void;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
  readonly onToggleAutomation: (patch: Partial<V13AutomationConfig>) => void;
}

const NEXT_STAGE_MAP: Record<string, V13RealmStage> = {
  T00: 'T01',
  T01: 'T02',
  T02: 'T03',
  T03: 'T04',
  T04: 'T05',
  T05: 'T06',
  T06: 'T07',
  T07: 'T08',
  T08: 'T09',
  T09: 'T10',
  T10: 'T11',
  T11: 'T12',
};

export const V13OverviewPage: React.FC<Props> = ({
  vm,
  state,
  hostCopper = 0,
  combatHud,
  automationConfig,
  onOpenFb01Modal,
  onDispatchAction,
  onToggleAutomation,
}) => {
  const nextStage = NEXT_STAGE_MAP[vm.realmStage];
  const nextStageCost = nextStage ? V13_A02_REALM_COSTS[nextStage] : undefined;
  const reserveActive = state ? isOriginReconstructionReserveActive(state) : false;
  const ch1 = vm.ch1Content;
  const ch1BossClearedCount = ['RB01', 'RB02', 'RB03', 'CB01'].filter((id) =>
    vm.bossFirstClear.includes(id)
  ).length;

  return (
    <div className="v13-grid" data-testid="v13-page-overview">
      <div className="v13-card">
        <h3>超脱境界与权限总览</h3>
        <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
          <div>当前境界：{vm.realmStage} · {vm.realmName}</div>
          <div>当前权限：{vm.authorityTier}</div>
          <div>超脱道验：{vm.daoExp}</div>
          <div>道果数量：{vm.daoFruit}</div>
          <div>最高结局：{vm.endingsSummary.highestEnding ?? '尚未抉择'}</div>
          <div>经济权威：{V13_FORMAL_ECONOMIC_AUTHORITY_VERSION}</div>
          {state && (
            <div data-testid="v13-all9-balance-bar" style={{ marginTop: 6, fontSize: '0.78rem', opacity: 0.9 }}>
              九资源余额：大道精华 {state.currencies.dao_origin} · 原初道源 {state.currencies.primal_source} · 岁月结晶 {state.currencies.time_crystal} · 因果碎片 {state.currencies.karma_shard} · 虚无精华 {state.currencies.void_essence} · 真我印记 {state.currencies.true_self_mark} · 世界之心 {state.currencies.world_heart} · 超脱印记 {state.currencies.transcend_mark} · 铜钱 {hostCopper}
            </div>
          )}
          {reserveActive && (
            <div data-testid="v13-d124-reserve-banner" style={{ marginTop: 4, fontSize: '0.78rem', color: '#f0b43c' }}>
              D124 留存保护生效中：RW06 尚未启动，世界之心（留存≥4）与超脱印记（留存≥8）受防死锁保护。
            </div>
          )}
          {state && nextStage && nextStageCost && (
            <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem' }}>下一境 {nextStage} 突破消耗：</span>
              <V13All9CostBadge cost={nextStageCost} state={state} hostCopper={hostCopper} testId="v13-next-realm-cost" />
            </div>
          )}
        </div>
        <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {nextStage && (
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-btn-realm-breakthrough"
              onClick={() =>
                vm.realmStage === 'T00'
                  ? onDispatchAction({
                      type: 'CH1_EXECUTE_T01_BREAKTHROUGH',
                      txId: `tx_ui_ch1_bt_T01_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  : vm.realmStage === 'T01'
                    ? onDispatchAction({
                        type: 'CH2_EXECUTE_T02_BREAKTHROUGH',
                        txId: `tx_ui_ch2_bt_T02_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    : vm.realmStage === 'T02'
                      ? onDispatchAction({
                          type: 'CH3_EXECUTE_T03_BREAKTHROUGH',
                          txId: `tx_ui_ch3_bt_T03_${Date.now()}`,
                          timestamp: Date.now(),
                        })
                      : vm.realmStage === 'T03'
                        ? onDispatchAction({
                            type: 'CH3_EXECUTE_T04_BREAKTHROUGH',
                            txId: `tx_ui_ch3_bt_T04_${Date.now()}`,
                            timestamp: Date.now(),
                          })
                        : vm.realmStage === 'T04'
                          ? onDispatchAction({
                              type: 'CH5_PERFORM_T05_BREAKTHROUGH',
                              txId: `tx_ui_ch5_bt_T05_${Date.now()}`,
                              timestamp: Date.now(),
                            })
                          : vm.realmStage === 'T05'
                            ? onDispatchAction({
                                type: 'CH5_PERFORM_T06_BREAKTHROUGH',
                                txId: `tx_ui_ch5_bt_T06_${Date.now()}`,
                                timestamp: Date.now(),
                              })
                            : vm.realmStage === 'T06'
                              ? onDispatchAction({
                                  type: 'CH5_ATTEMPT_T07_BREAKTHROUGH',
                                  txId: `tx_ui_ch5_bt_T07_${Date.now()}`,
                                  timestamp: Date.now(),
                                })
                              : onDispatchAction({
                                  type: 'REALM_BREAKTHROUGH',
                                  targetStage: nextStage,
                                  txId: `tx_ui_bt_${nextStage}_${Date.now()}`,
                                  timestamp: Date.now(),
                                })
              }
            >
              手动突破至 {nextStage}
            </button>
          )}
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-toggle-auto-explore"
            onClick={() =>
              onToggleAutomation({ enabled: !automationConfig.enabled })
            }
          >
            自动探索：{automationConfig.enabled ? '已开启' : '已关闭'}
          </button>
        </div>
      </div>

      <div className="v13-card" data-testid="v13-ch5-overview-card">
        <h3>第五篇「诸世之外」进度总览（OPEN）</h3>
        <div style={{ fontSize: '0.85rem', lineHeight: 1.7 }}>
          <div>当前所在地图：{vm.ch5Content.currentMapId}（已解锁 {vm.ch5Content.unlockedMapIds.length} / 4 张正式地图）</div>
          <div>存在证明 P04：{vm.proofStates.P04 ?? 'S0'} · 虚无锚点 ANCHOR-03：L{vm.anchorLevels['ANCHOR-03'] ?? 0} · 存在感：{vm.ch5Content.existenceStability}/100</div>
          <div>探索节点：{vm.ch5Content.completedNodeIds.length} / 56 · 主线：{vm.ch5Content.completedMainQuestIds.length} / 8 · 支线：{vm.ch5Content.completedSideQuestIds.length} / 10 · 隐藏事件：{vm.ch5Content.triggeredHiddenEventIds.length} / 5</div>
          <div>DF_S06 印记：{vm.ch5Content.dfS06Claimed ? '3 / 3（已领取）' : '进行中'} · T07 封锁（待第六篇） · 第五篇收束：{vm.ch5Content.chapterClosed ? '已收束' : '进行中'}</div>
        </div>
      </div>

      <div className="v13-card" data-testid="v13-ch4-overview-card">
        <h3>第四篇「大道尽头」进度总览（OPEN）</h3>
        <div style={{ fontSize: '0.85rem', lineHeight: 1.7 }}>
          <div>当前所在地图：{vm.ch4Content.activeMapId}（已解锁 {vm.ch4Content.unlockedMapIds.length} / 4 张正式地图）</div>
          <div>大道证明 P01：{vm.proofStates.P01 ?? 'S0'} · DF_S05 印记：{vm.ch4Content.dfS05SubItemsCompleted.length} / 4 · 无道压制：{vm.ch4Content.suppressionStackCount}/3（已恢复 {vm.ch4Content.suppressionRecoveredCount} 次）</div>
          <div>探索节点：{vm.ch4Content.completedNodeIds.length} / 64 · 主线：{vm.ch4Content.completedMainQuestIds.length} / 8 · 支线：{vm.ch4Content.completedSideQuestIds.length} / 11 · 隐藏事件：{vm.ch4Content.triggeredHiddenEventIds.length} / 5</div>
          <div>T05 突破状态：已于第五篇开放（当前境界 {vm.realmStage}） · 第四篇收束：{vm.ch4Content.chapterClosed ? '已收束' : '进行中'}</div>
        </div>
      </div>

      <div className="v13-card" data-testid="v13-ch3-overview-card">
        <h3>第三篇「诸世因果」进度总览（OPEN）</h3>
        <div style={{ fontSize: '0.85rem', lineHeight: 1.7 }}>
          <div>当前所在地图：{vm.ch3Content.activeMapId}（已解锁 {vm.ch3Content.unlockedMapIds.length} / 4 张正式地图）</div>
          <div>因果锚点 ANCHOR-02：L{vm.anchorLevels['ANCHOR-02'] ?? 0} · 因果证明 P02：{vm.proofStates.P02 ?? 'S0'}</div>
          <div>探索节点：{vm.ch3Content.completedNodeIds.length} / 64 · 主线：{vm.ch3Content.completedMainQuestIds.length} / 8 · 支线：{vm.ch3Content.completedSideQuestIds.length} / 12 · 隐藏事件：{vm.ch3Content.triggeredHiddenEventIds.length} / 6</div>
          <div>后置逆岁试炼：{vm.ch3Content.postReverseTimeTrialCompleted ? '已完成' : '未完成'} · 第三篇收束：{vm.ch3Content.chapterClosed ? '已收束' : '进行中'}</div>
        </div>
      </div>

      <div className="v13-card" data-testid="v13-ch2-overview-card">
        <h3>第二篇「万古岁月」进度总览（OPEN）</h3>
        <div style={{ fontSize: '0.85rem', lineHeight: 1.7 }}>
          <div>当前所在地图：{vm.ch2Content.activeMapId}（已解锁 {vm.ch2Content.unlockedMapIds.length} / 4 张正式地图）</div>
          <div>当前世界状态：{vm.currentWorldState} · 岁月锚点 ANCHOR-01：L{vm.anchorLevels['ANCHOR-01'] ?? 0}</div>
          <div>探索节点：{vm.ch2Content.completedNodeIds.length} / 56 · 主线：{vm.ch2Content.completedMainQuestIds.length} / 8 · 支线：{vm.ch2Content.completedSideQuestIds.length} / 10</div>
          <div>岁月证明 P03：{vm.proofStates.P03 ?? 'S0'} · 第二篇闭环：{vm.ch2Content.chapterClosed ? '已收束' : '进行中'}</div>
        </div>
      </div>

      <div className="v13-card" data-testid="v13-ch1-overview-card">
        <h3>第一篇「高原余烬」进度总览（OPEN）</h3>
        <div style={{ fontSize: '0.85rem', lineHeight: 1.7 }}>
          <div>当前所在地图：{ch1.activeMapId}（已解锁 {ch1.unlockedMapIds.length} / 4 张正式地图）</div>
          <div>探索节点：{ch1.completedNodeIds.length} / 48 · 核心采样：{ch1.dfS01SubItemsCompleted.length} / 4</div>
          <div>主线任务：{ch1.completedMainQuestIds.length} / 8 · 支线：{ch1.completedSideQuestIds.length} / 9 · 隐藏事件：{ch1.triggeredHiddenEventIds.length} / 4</div>
          <div>首领首胜：{ch1BossClearedCount} / 4（RB01～RB03、CB01） · 章节状态：{ch1.chapterClosed ? '已闭环' : '进行中'}</div>
        </div>
        <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-overview-btn-q1"
            onClick={() =>
              onDispatchAction({
                type: 'CH1_SUBMIT_CORE_RESEARCH_Q1',
                txId: `tx_ov_q1_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            呈交核心研究（晋升 Q1）
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-overview-btn-dfs01"
            onClick={() =>
              onDispatchAction({
                type: 'CH1_CLAIM_DAO_FRUIT_DF_S01',
                txId: `tx_ov_df_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            结算道果 DF_S01 (+26)
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-overview-btn-closure"
            onClick={() =>
              onDispatchAction({
                type: 'CH1_COMPLETE_CLOSURE',
                txId: `tx_ov_close_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            收束第一篇闭环
          </button>
        </div>
      </div>

      <div className="v13-card" data-testid="v13-overview-ch7-card">
        <h3>第七篇「原初之地」进度摘要（CONTENT-07）</h3>
        <div style={{ fontSize: '0.84rem', lineHeight: 1.7 }}>
          <div>探索节点：{vm.ch7Content.completedNodeIds.length}/64 · 主线：{vm.ch7Content.completedMainQuestIds.length}/8 · Boss：{vm.ch7Content.clearedBossIds.length}/4</div>
          <div>原初证明 P07：{vm.proofStates.P07 ?? 'S0'} · 权限：{vm.authorityTier} · 道果：{vm.daoFruit}/255</div>
          <div>世界之心：{vm.currencies.world_heart} · 超脱印记：{vm.currencies.transcend_mark} · 收束：{vm.ch7Content.chapterClosed ? '已收束' : '进行中'}</div>
        </div>
      </div>

      <div className="v13-card">
        <h3>第十三卷资源与存档健康</h3>
        <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
          <div>大道本源：{vm.currencies.dao_origin} · 虚无精华：{vm.currencies.void_essence}</div>
          <div>因果碎片：{vm.currencies.karma_shard} · 岁月晶核：{vm.currencies.time_crystal}</div>
          <div>太初本源：{vm.currencies.primal_source} · 界心：{vm.currencies.world_heart}</div>
          <div>超脱印记：{vm.currencies.transcend_mark} · 真我印记：{vm.currencies.true_self_mark}</div>
          <div>
            存档体积：{vm.saveSizeReport.serializedBytes} B / 目标 {vm.saveSizeReport.candidateTargetBytes} B（上限 256KB）
          </div>
          <div>
            地图契约：{vm.mapAuthoritySummary.officialMapCount} 正式 + {vm.mapAuthoritySummary.hiddenMapCount} 隐藏 + {vm.mapAuthoritySummary.independentReconstructedWorldCount} 独立重构世界
          </div>
        </div>
      </div>

      <V13CombatHudPanel hud={combatHud} onOpenFb01Modal={onOpenFb01Modal} />
    </div>
  );
};
