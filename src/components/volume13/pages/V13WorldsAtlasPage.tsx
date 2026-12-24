import React, { useState } from 'react';
import { V13Ch9HiddenMapsPanel } from './V13Ch9HiddenMapsPanel';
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
  CH3_MAP_DEFINITIONS,
  CH3_EXPLORATION_NODES,
  CH3_MAIN_QUESTS,
  CH3_SIDE_QUESTS,
  CH3_HIDDEN_EVENTS,
  CH3_REPEATABLE_EVENTS,
  CH3_MONSTERS,
  CH3_BOSSES,
  CH3_OPTIONAL_SINKS,
  type V13Ch3MapId,
  CH4_OFFICIAL_MAPS,
  CH4_EXPLORATION_NODES,
  CH4_MAIN_QUESTS,
  CH4_SIDE_QUESTS,
  CH4_HIDDEN_EVENTS,
  CH4_REPEATABLE_EVENTS,
  CH4_MONSTERS,
  CH4_BOSSES,
  CH4_OPTIONAL_SINKS,
  type V13Ch4MapId,
  CH5_MAPS,
  CH5_EXPLORATION_NODES,
  CH5_MAIN_QUESTS,
  CH5_SIDE_QUESTS,
  CH5_HIDDEN_EVENTS,
  CH5_REPEATABLE_EVENTS,
  CH5_REGULAR_MONSTERS,
  CH5_BOSSES,
  CH5_OPTIONAL_SINKS,
  evaluateCh5ExistenceStability,
  type V13Ch5MapId,
  CH6_MAPS,
  CH6_EXPLORATION_NODES,
  CH6_MAIN_QUESTS,
  CH6_SIDE_QUESTS,
  CH6_HIDDEN_EVENTS,
  CH6_REPEATABLE_EVENTS,
  CH6_REGULAR_MONSTERS,
  CH6_BOSSES,
  CH6_OPTIONAL_SINKS,
  type V13Ch6MapId,
  V13_SIX_TRUE_SELF_TRIALS,
  CH7_OFFICIAL_MAPS,
  CH7_EXPLORATION_NODES,
  CH7_PRIMORDIAL_RESEARCH,
  CH7_MAIN_QUESTS,
  CH7_SIDE_QUESTS,
  CH7_HIDDEN_EVENTS,
  CH7_REPEATABLE_EVENTS,
  CH7_REGULAR_MONSTERS,
  CH7_BOSSES,
  CH7_OPTIONAL_SINKS,
  CH8_OFFICIAL_MAPS,
  CH8_EXPLORATION_NODES,
  CH8_T12_RITUAL_STAGES,
  CH8_MAIN_QUESTS,
  CH8_SIDE_QUESTS,
  CH8_HIDDEN_EVENTS,
  CH8_REPEATABLE_EVENTS,
  CH8_REGULAR_MONSTERS,
  CH8_REGIONAL_BOSSES,
  CH8_OPTIONAL_SINKS,
  type V13Ch8MapId,
  type Volume13State,
} from '../../../game/volume13';

interface Props {
  readonly vm: V13UiViewModel;
  readonly v13State?: Volume13State;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
}

const AUTO_STRATEGIES: readonly { id: V13AutoExploreStrategyId; label: string }[] = [
  { id: 'mainline_first', label: '主线优先' },
  { id: 'resource_first', label: '道源优先' },
  { id: 'dao_first', label: '道境优先' },
  { id: 'deep_explore', label: '深度探索' },
  { id: 'free_explore', label: '自由探索' },
];

export const V13WorldsAtlasPage: React.FC<Props> = ({ vm, v13State, onDispatchAction }) => {
  const ch1 = vm.ch1Content;
  const ch2 = vm.ch2Content;
  const ch3 = vm.ch3Content;
  const ch4 = vm.ch4Content;
  const ch5 = vm.ch5Content;
  const ch6 = vm.ch6Content;
  const ch7 = vm.ch7Content;
  const ch8 = vm.ch8Content;
  const [activeChapterTab, setActiveChapterTab] = useState<'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5' | 'ch6' | 'ch7' | 'ch8'>(
    ch7.chapterClosed ? 'ch8' : ch6.chapterClosed ? 'ch7' : ch5.chapterClosed ? 'ch6' : ch4.chapterClosed ? 'ch5' : ch3.chapterClosed ? 'ch4' : ch2.chapterClosed ? 'ch3' : vm.realmStage !== 'T00' && ch1.chapterClosed ? 'ch2' : 'ch1'
  );
  const activeMapId = ch1.activeMapId;
  const ch2ActiveMapId = ch2.activeMapId;
  const ch3ActiveMapId = ch3.activeMapId;
  const ch4ActiveMapId = ch4.activeMapId;
  const ch5ActiveMapId = ch5.currentMapId;
  const ch6ActiveMapId = ch6.currentMapId;
  const ch7ActiveMapId = ch7.currentMapId;
  const ch8ActiveMapId = ch8.currentMapId;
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

  const ch3ActiveMap = CH3_MAP_DEFINITIONS.find((m) => m.mapId === ch3ActiveMapId) ?? CH3_MAP_DEFINITIONS[0];
  const ch3MapNodes = CH3_EXPLORATION_NODES.filter((n) => n.mapId === ch3ActiveMapId);
  const ch3MapMainQuests = CH3_MAIN_QUESTS.filter((q) => q.mapId === ch3ActiveMapId);
  const ch3MapSideQuests = CH3_SIDE_QUESTS.filter((q) => q.mapId === ch3ActiveMapId);
  const ch3MapHiddenEvents = CH3_HIDDEN_EVENTS.filter((e) => e.mapId === ch3ActiveMapId);
  const ch3MapRepeatEvents = CH3_REPEATABLE_EVENTS.filter((e) => e.mapId === ch3ActiveMapId);
  const ch3MapMonsters = CH3_MONSTERS.filter((m) => m.mapId === ch3ActiveMapId);
  const ch3MapBosses = CH3_BOSSES.filter((b) => b.mapId === ch3ActiveMapId);

  const ch4ActiveMap = CH4_OFFICIAL_MAPS.find((m) => m.mapId === ch4ActiveMapId) ?? CH4_OFFICIAL_MAPS[0];
  const ch4MapNodes = CH4_EXPLORATION_NODES.filter((n) => n.mapId === ch4ActiveMapId);
  const ch4MapMainQuests = CH4_MAIN_QUESTS.filter((q) => q.mapId === ch4ActiveMapId);
  const ch4MapSideQuests = CH4_SIDE_QUESTS.filter((q) => q.mapId === ch4ActiveMapId);
  const ch4MapHiddenEvents = CH4_HIDDEN_EVENTS.filter((e) => e.mapId === ch4ActiveMapId);
  const ch4MapRepeatEvents = CH4_REPEATABLE_EVENTS.filter((e) => e.mapId === ch4ActiveMapId);
  const ch4MapMonsters = CH4_MONSTERS.filter((m) => m.mapId === ch4ActiveMapId);
  const ch4MapBosses = CH4_BOSSES.filter((b) => b.mapId === ch4ActiveMapId);

  const ch5ActiveMap = CH5_MAPS.find((m) => m.mapId === ch5ActiveMapId) ?? CH5_MAPS[0];
  const ch5MapNodes = CH5_EXPLORATION_NODES.filter((n) => n.mapId === ch5ActiveMapId);
  const ch5MapMainQuests = CH5_MAIN_QUESTS.filter((q) => q.mapId === ch5ActiveMapId);
  const ch5MapSideQuests = CH5_SIDE_QUESTS.filter((q) => q.mapId === ch5ActiveMapId);
  const ch5MapHiddenEvents = CH5_HIDDEN_EVENTS.filter((e) => e.mapId === ch5ActiveMapId);
  const ch5MapRepeatEvents = CH5_REPEATABLE_EVENTS.filter((e) => e.mapId === ch5ActiveMapId);
  const ch5MapMonsters = CH5_REGULAR_MONSTERS.filter((m) => m.mapId === ch5ActiveMapId);
  const ch5MapBosses = CH5_BOSSES.filter((b) => b.mapId === ch5ActiveMapId);
  const ch5StabilityEval = evaluateCh5ExistenceStability(ch5.existenceStability);

  const ch6ActiveMap = CH6_MAPS.find((m) => m.mapId === ch6ActiveMapId) ?? CH6_MAPS[0];
  const ch6MapNodes = CH6_EXPLORATION_NODES.filter((n) => n.mapId === ch6ActiveMapId);
  const ch6MapMainQuests = CH6_MAIN_QUESTS.filter((q) => q.mapId === ch6ActiveMapId);
  const ch6MapSideQuests = CH6_SIDE_QUESTS.filter((q) => q.mapId === ch6ActiveMapId);
  const ch6MapHiddenEvents = CH6_HIDDEN_EVENTS.filter((e) => e.mapId === ch6ActiveMapId);
  const ch6MapRepeatEvents = CH6_REPEATABLE_EVENTS.filter((e) => e.mapId === ch6ActiveMapId);
  const ch6MapMonsters = CH6_REGULAR_MONSTERS.filter((m) => m.mapId === ch6ActiveMapId);
  const ch6MapBosses = CH6_BOSSES.filter((b) => b.mapId === ch6ActiveMapId);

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
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-atlas-chapter-tab-3"
              style={{ fontWeight: activeChapterTab === 'ch3' ? 700 : 400 }}
              onClick={() => setActiveChapterTab('ch3')}
            >
              第三篇「诸世因果」(XIII-09～12 · OPEN)
            </button>
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-atlas-chapter-tab-4"
              style={{ fontWeight: activeChapterTab === 'ch4' ? 700 : 400 }}
              onClick={() => setActiveChapterTab('ch4')}
            >
              第四篇「大道尽头」(XIII-13～16 · OPEN)
            </button>
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-atlas-chapter-tab-5"
              style={{ fontWeight: activeChapterTab === 'ch5' ? 700 : 400 }}
              onClick={() => setActiveChapterTab('ch5')}
            >
              第五篇「诸世之外」(XIII-17～20 · OPEN)
            </button>
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-atlas-chapter-tab-6"
              style={{ fontWeight: activeChapterTab === 'ch6' ? 700 : 400 }}
              onClick={() => setActiveChapterTab('ch6')}
            >
              第六篇「真我唯一」(XIII-21～24 · OPEN)
            </button>
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-atlas-chapter-tab-7"
              style={{ fontWeight: activeChapterTab === 'ch7' ? 700 : 400 }}
              onClick={() => setActiveChapterTab('ch7')}
            >
              第七篇「原初之地」(XIII-25～28 · OPEN)
            </button>
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-atlas-chapter-tab-8"
              style={{ fontWeight: activeChapterTab === 'ch8' ? 700 : 400 }}
              onClick={() => setActiveChapterTab('ch8')}
            >
              第八篇「超脱诸世」(XIII-29～32 · OPEN)
            </button>
          </div>
          <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>
            全卷 8 篇 · 32 正式地图 / 464 正式节点均已开放 · 8 隐藏地图 (XIII-H01～H08) 与 6 重构世界 (RW01～RW06) 仍为 PENDING_CONTENT
          </div>
        </div>
      </div>

      {activeChapterTab === 'ch8' && (
        <>
          <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-ch8-authority-summary">
            <h3>第八篇「超脱诸世」终局主线、七权能归一与 FB01 工作台（CONTENT-08 · OPEN）</h3>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
              <div>
                进度：探索节点 {ch8.completedNodeIds.length}/{CH8_EXPLORATION_NODES.length} · 主线 {ch8.completedMainQuestIds.length}/{CH8_MAIN_QUESTS.length} · 支线 {ch8.completedSideQuestIds.length}/{CH8_SIDE_QUESTS.length} · 隐藏事件 {ch8.triggeredHiddenEventIds.length}/{CH8_HIDDEN_EVENTS.length} · 境界 {vm.realmStage} · 权限 {vm.authorityTier} · 道果 {vm.daoFruit}
              </div>
              <div>
                生死双态：{ch8.lifeDeathState}（连续性：{ch8.existenceContinuityVerified ? '已验证' : '待验证'}）· P05：{vm.proofStates.P05 ?? 'S0'} · AUTH-06 A2/A4：{ch8.auth06A2Qualified ? 'A2' : '-'}/{ch8.auth06A4Qualified ? 'A4' : '-'} · AUTH-07 A4：{ch8.auth07A4Qualified ? '已取得' : '未取得'} · 七权能归一：{ch8.unificationCertCompleted ? '已认证' : '未认证'} · T12 仪式：{ch8.t12RitualCompletedStages.length}/{CH8_T12_RITUAL_STAGES.length} · 稳定性校验：{ch8.t12StabilityChecks.existenceStability}/{ch8.t12StabilityChecks.causalStability}/{ch8.t12StabilityChecks.anchorStability}/{ch8.t12StabilityChecks.proofResonanceStability}
              </div>
              <div style={{ opacity: 0.85 }}>
                终局稀缺账本：世界之心 {vm.currencies.world_heart} · 超脱印记 {vm.currencies.transcend_mark} · 区域 Boss {ch8.clearedBossIds.filter((b) => b.startsWith('RB')).length}/{CH8_REGIONAL_BOSSES.length} · FB01 三世铜棺之主：{ch8.fb01Cleared ? '已首通（Q12 / E072 实付0 / 超脱真经）' : '待在线亲手挑战'} · 正式结局：{ch8.selectedEndingId ?? '未选择（绝不自动选）'} · 隐藏图/重构世界严密封锁
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {!ch8.initialized && (
                <button
                  type="button"
                  className="v13-btn"
                  data-testid="v13-btn-ch8-init"
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH8_INIT',
                      txId: `tx_ui_ch8_init_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  开启第八篇「超脱诸世」
                </button>
              )}
              {CH8_OFFICIAL_MAPS.map((m) => {
                const unlocked = ch8.unlockedMapIds.includes(m.mapId);
                const doneCount = ch8.completedNodeIds.filter((id) =>
                  CH8_EXPLORATION_NODES.some((n) => n.nodeId === id && n.mapId === m.mapId)
                ).length;
                const isActive = ch8ActiveMapId === m.mapId;
                return (
                  <button
                    key={m.mapId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch8-map-${m.mapId}`}
                    style={{ fontWeight: isActive ? 700 : 400 }}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH8_ENTER_MAP',
                        mapId: m.mapId as V13Ch8MapId,
                        txId: `tx_ui_ch8_map_${m.mapId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {m.mapId}「{m.name}」({doneCount}/{m.nodeCount}){unlocked ? '' : ' [待前置]'}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-state-death" onClick={() => onDispatchAction({ type: 'CH8_TOGGLE_LIFE_DEATH', targetState: 'DEATH', txId: `tx_ui_ch8_ld_${Date.now()}`, timestamp: Date.now() })}>
                切换死域态
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-continuity" onClick={() => onDispatchAction({ type: 'CH8_VERIFY_CONTINUITY', txId: `tx_ui_ch8_cont_${Date.now()}`, timestamp: Date.now() })}>
                验证存在连续性 (+3超脱印记)
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-p05-s1" onClick={() => onDispatchAction({ type: 'CH8_ADVANCE_P05_PROOF', targetState: 'S1', txId: `tx_ui_ch8_p05s1_${Date.now()}`, timestamp: Date.now() })}>
                推进 P05 → S1
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-p05-s2" onClick={() => onDispatchAction({ type: 'CH8_ADVANCE_P05_PROOF', targetState: 'S2', txId: `tx_ui_ch8_p05s2_${Date.now()}`, timestamp: Date.now() })}>
                推进 P05 → S2 (+2心/+3印)
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-auth06-a2" onClick={() => onDispatchAction({ type: 'CH8_UNLOCK_AUTH06_QUAL', tier: 2, txId: `tx_ui_ch8_a06a2_${Date.now()}`, timestamp: Date.now() })}>
                AUTH-06 A2 资格
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-auth06-a4" onClick={() => onDispatchAction({ type: 'CH8_UNLOCK_AUTH06_QUAL', tier: 4, txId: `tx_ui_ch8_a06a4_${Date.now()}`, timestamp: Date.now() })}>
                AUTH-06 A4 资格
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-boss-RB22" onClick={() => onDispatchAction({ type: 'CH8_FIGHT_TARGET', targetId: 'RB22', isBoss: true, txId: `tx_ui_ch8_rb22_${Date.now()}`, timestamp: Date.now() })}>
                挑战 RB22 彼岸生死主宰
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-dfs11" onClick={() => onDispatchAction({ type: 'CH8_CLAIM_DF_S11', txId: `tx_ui_ch8_dfs11_${Date.now()}`, timestamp: Date.now() })}>
                领取 DF_S11 (+25道果→280)
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-t11" onClick={() => onDispatchAction({ type: 'CH8_PERFORM_T11_BREAKTHROUGH', txId: `tx_ui_ch8_t11_${Date.now()}`, timestamp: Date.now() })}>
                突破 T11 半步祭道之上
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-formless" onClick={() => onDispatchAction({ type: 'CH8_COMPLETE_FORMLESS_STUDY', txId: `tx_ui_ch8_fl_${Date.now()}`, timestamp: Date.now() })}>
                无相真境研习 (+4印)
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-anchor04" onClick={() => onDispatchAction({ type: 'CH8_COMPLETE_ANCHOR04', txId: `tx_ui_ch8_a04_${Date.now()}`, timestamp: Date.now() })}>
                ANCHOR-04 定锚 (+2心/+4印)
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-auth07-a4" onClick={() => onDispatchAction({ type: 'CH8_UNLOCK_AUTH07_A4_QUAL', txId: `tx_ui_ch8_a07_${Date.now()}`, timestamp: Date.now() })}>
                AUTH-07 A4 资格 (+3印)
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-dfs12" onClick={() => onDispatchAction({ type: 'CH8_CLAIM_DF_S12_PRE', txId: `tx_ui_ch8_dfs12_${Date.now()}`, timestamp: Date.now() })}>
                领取 DF_S12 (+5道果→285)
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-boss-RB23" onClick={() => onDispatchAction({ type: 'CH8_FIGHT_TARGET', targetId: 'RB23', isBoss: true, txId: `tx_ui_ch8_rb23_${Date.now()}`, timestamp: Date.now() })}>
                挑战 RB23 无相归源裁决者
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-unify" onClick={() => onDispatchAction({ type: 'CH8_CERTIFY_UNIFICATION', txId: `tx_ui_ch8_unify_${Date.now()}`, timestamp: Date.now() })}>
                七权能归一认证 (-14超脱印记)
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-t12" onClick={() => onDispatchAction({ type: 'CH8_PERFORM_T12_BREAKTHROUGH', txId: `tx_ui_ch8_t12_${Date.now()}`, timestamp: Date.now() })}>
                原子突破 T12 祭道之上 (Q11/300/7×S3)
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-fb01" onClick={() => onDispatchAction({ type: 'CH8_RUN_FB01_ENCOUNTER', isOnlineRealRun: true, txId: `tx_ui_ch8_fb01_${Date.now()}`, timestamp: Date.now() })}>
                在线挑战 FB01 三世铜棺之主 (Q12/E072)
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-boss-RB24" onClick={() => onDispatchAction({ type: 'CH8_FIGHT_TARGET', targetId: 'RB24', isBoss: true, txId: `tx_ui_ch8_rb24_${Date.now()}`, timestamp: Date.now() })}>
                可选试炼 RB24 彼岸真意守望者
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-ending-guardian" onClick={() => onDispatchAction({ type: 'CH8_CHOOSE_ENDING', endingId: 'eternal_guardian', playerConfirmedSelection: true, txId: `tx_ui_ch8_end_g_${Date.now()}`, timestamp: Date.now() })}>
                选择结局：万古守望者（不依赖 FB01）
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-ending-transcend" onClick={() => onDispatchAction({ type: 'CH8_CHOOSE_ENDING', endingId: 'transcend_all_worlds', playerConfirmedSelection: true, txId: `tx_ui_ch8_end_t_${Date.now()}`, timestamp: Date.now() })}>
                选择结局：超脱诸世（真结局）
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-ending-longevity" onClick={() => onDispatchAction({ type: 'CH8_CHOOSE_ENDING', endingId: 'eternal_longevity', playerConfirmedSelection: true, txId: `tx_ui_ch8_end_l_${Date.now()}`, timestamp: Date.now() })}>
                检验结局：万古长生（隐藏结局·封锁）
              </button>
              <button type="button" className="v13-btn" data-testid="v13-btn-ch8-offline-24h" onClick={() => onDispatchAction({ type: 'CH8_SETTLE_OFFLINE', elapsedMs: 24 * 3_600_000, txId: `tx_ui_ch8_off_${Date.now()}`, timestamp: Date.now() })}>
                第八篇 24h 离线结算
              </button>
            </div>
          </div>

          <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-ch8-nodes-and-ritual">
            <h4>{ch8ActiveMapId} 探索节点、七阶段 T12 仪式与稳定性校验</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {CH8_EXPLORATION_NODES.filter((n) => n.mapId === ch8ActiveMapId).map((n) => {
                const done = ch8.completedNodeIds.includes(n.nodeId);
                return (
                  <button
                    key={n.nodeId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch8-node-${n.nodeId}`}
                    onClick={() => onDispatchAction({ type: 'CH8_EXPLORE_NODE', nodeId: n.nodeId, txId: `tx_ui_ch8_n_${n.nodeId}_${Date.now()}`, timestamp: Date.now() })}
                  >
                    {done ? '✓ ' : ''}{n.nodeId} {n.name}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {CH8_T12_RITUAL_STAGES.map((st) => {
                const done = ch8.t12RitualCompletedStages.includes(st.stageId);
                return (
                  <button
                    key={st.stageId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch8-ritual-${st.stageId}`}
                    onClick={() => onDispatchAction({ type: 'CH8_ADVANCE_T12_RITUAL', stageId: st.stageId, txId: `tx_ui_ch8_rit_${st.stageId}_${Date.now()}`, timestamp: Date.now() })}
                  >
                    {done ? '✓ ' : ''}{st.stageIndex}.{st.name}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }} data-testid="v13-ch8-main-quests">
              {CH8_MAIN_QUESTS.map((q) => {
                const done = ch8.completedMainQuestIds.includes(q.questId);
                return (
                  <button
                    key={q.questId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch8-mq-${q.questId}`}
                    onClick={() => onDispatchAction({ type: 'CH8_COMPLETE_MAIN_QUEST', questId: q.questId, txId: `tx_ui_ch8_mq_${q.questId}_${Date.now()}`, timestamp: Date.now() })}
                  >
                    {done ? '✓ ' : ''}{q.questId} {q.name}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {CH8_REGULAR_MONSTERS.filter((m) => m.mapId === ch8ActiveMapId).map((m) => (
                <button
                  key={m.monsterId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch8-mob-${m.monsterId}`}
                  onClick={() => onDispatchAction({ type: 'CH8_FIGHT_TARGET', targetId: m.monsterId, isBoss: false, txId: `tx_ui_ch8_mob_${m.monsterId}_${Date.now()}`, timestamp: Date.now() })}
                >
                  {ch8.clearedMonsterIds.includes(m.monsterId) ? '✓ ' : ''}{m.monsterId} {m.name}
                </button>
              ))}
              {CH8_OPTIONAL_SINKS.map((s) => (
                <button
                  key={s.sinkId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch8-sink-${s.sinkId}`}
                  onClick={() => onDispatchAction({ type: 'CH8_SPEND_OPTIONAL_SINK', sinkId: s.sinkId, txId: `tx_ui_ch8_sink_${s.sinkId}_${Date.now()}`, timestamp: Date.now() })}
                >
                  {s.name} ({ch8.optionalSinkClaims[s.sinkId] ?? 0}/{s.maxPurchases})
                </button>
              ))}
            </div>
            {ch8.recentLogs.length > 0 && (
              <div style={{ fontSize: '0.78rem', opacity: 0.85, marginTop: 8, maxHeight: 110, overflowY: 'auto' }}>
                {ch8.recentLogs.slice(-6).reverse().map((log, i) => (
                  <div key={i}>· {log}</div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {activeChapterTab === 'ch7' && (
        <>
          <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-ch7-authority-summary">
            <h3>第七篇「原初之地」实战探索与原初研究工作台（CONTENT-07 · OPEN）</h3>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
              <div>
                进度：探索节点 {ch7.completedNodeIds.length}/{CH7_EXPLORATION_NODES.length} · 主线 {ch7.completedMainQuestIds.length}/{CH7_MAIN_QUESTS.length} · 支线 {ch7.completedSideQuestIds.length}/{CH7_SIDE_QUESTS.length} · 隐藏事件 {ch7.triggeredHiddenEventIds.length}/{CH7_HIDDEN_EVENTS.length} · 权限 {vm.authorityTier} · 境界 {vm.realmStage} · 道果 {vm.daoFruit}
              </div>
              <div>
                原初研究印证：{Object.values(ch7.primordialResearch).filter((r) => r.stage === 'verified').length}/{CH7_PRIMORDIAL_RESEARCH.length} · 原初证明 P07：{vm.proofStates.P07 ?? 'S0'} · 破命A4资格：{ch7.auth04A4Qualified ? '已取得' : '未取得'} · DF_S09：{ch7.dfS09Claimed ? '已领(+26)' : '未领'} · DF_S10：{ch7.dfS10Claimed ? '已领(+25)' : '未领'} · 第七篇收束：{ch7.chapterClosed ? '已收束' : '进行中'}
              </div>
              <div style={{ opacity: 0.85 }}>
                稀缺终局账本：世界之心 {vm.currencies.world_heart}（XIII-24 补领：{ch7.xiii24DeferredWorldHeartClaimed ? '已领' : '待领'}）· 超脱印记 {vm.currencies.transcend_mark} · 普通怪 {ch7.clearedMonsterIds.length}/{CH7_REGULAR_MONSTERS.length} · Boss {ch7.clearedBossIds.length}/{CH7_BOSSES.length} · 第八篇/重构世界/FB01 仍严密封锁
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {CH7_OFFICIAL_MAPS.map((m) => {
                const unlocked = ch7.unlockedMapIds.includes(m.mapId);
                const doneCount = ch7.completedNodeIds.filter((id) =>
                  CH7_EXPLORATION_NODES.some((n) => n.nodeId === id && n.mapId === m.mapId)
                ).length;
                const isActive = ch7ActiveMapId === m.mapId;
                return (
                  <button
                    key={m.mapId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch7-map-${m.mapId}`}
                    style={{ fontWeight: isActive ? 700 : 400 }}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH7_ENTER_MAP',
                        mapId: m.mapId,
                        txId: `tx_ui_ch7_map_${m.mapId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {m.mapId}「{m.name}」({doneCount}/{m.nodeCount}){unlocked ? '' : ' [待前置]'}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-init"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_INIT',
                    txId: `tx_ui_ch7_init_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                开启第七篇「原初之地」
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-xiii24-wh"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_CLAIM_XIII24_WORLD_HEART',
                    txId: `tx_ui_ch7_wh_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                补领 XIII-24 冻结世界之心 (+1)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-dfs09"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_CLAIM_DF_S09',
                    txId: `tx_ui_ch7_dfs09_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                领取 DF_S09 (+26道果 → 230)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-t09"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_PERFORM_T09_BREAKTHROUGH',
                    txId: `tx_ui_ch7_t09_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                突破 T09 无相超脱
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-q10"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_GRANT_Q10_PERMISSION',
                    txId: `tx_ui_ch7_q10_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                晋升 Q10 原初证明权限
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-dfs10"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_CLAIM_DF_S10',
                    txId: `tx_ui_ch7_dfs10_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                领取 DF_S10 (+25道果 → 255)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-t10"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_PERFORM_T10_BREAKTHROUGH',
                    txId: `tx_ui_ch7_t10_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                突破 T10 原初超脱
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-close"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_CLOSE_CHAPTER',
                    txId: `tx_ui_ch7_close_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                收束第七篇闭环
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-auth04-a4"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_UNLOCK_AUTH04_A4_QUAL',
                    txId: `tx_ui_ch7_a04_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                取得破命 A4 资格
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-p07-s1"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_ADVANCE_P07_PROOF',
                    targetState: 'S1',
                    txId: `tx_ui_ch7_p07s1_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                推进 P07 (S1)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-p07-s2"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_ADVANCE_P07_PROOF',
                    targetState: 'S2',
                    txId: `tx_ui_ch7_p07s2_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                完成 P07 (S2)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch7-offline"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH7_SETTLE_OFFLINE',
                    elapsedMs: 24 * 3_600_000,
                    txId: `tx_ui_ch7_off_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                第七篇离线结算 (24h)
              </button>
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch7-nodes-card">
            <h4>第七篇探索节点（当前地图：{ch7.currentMapId}）</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {CH7_EXPLORATION_NODES.filter((n) => n.mapId === ch7.currentMapId).map((n) => {
                const done = ch7.completedNodeIds.includes(n.nodeId);
                return (
                  <button
                    key={n.nodeId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch7-node-${n.nodeId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH7_EXPLORE_NODE',
                        nodeId: n.nodeId,
                        txId: `tx_ui_ch7_node_${n.nodeId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {n.nodeId} {done ? '✓' : ''}
                  </button>
                );
              })}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }} data-testid="v13-ch7-research-card">
              {CH7_PRIMORDIAL_RESEARCH.map((r) => {
                const st = ch7.primordialResearch[r.researchId]?.stage ?? 'available';
                const nextStage = st === 'evidence_collected' ? 'analyzed' : st === 'analyzed' ? 'verified' : 'evidence_collected';
                return (
                  <button
                    key={r.researchId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch7-pr-${r.researchId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH7_ADVANCE_PRIMORDIAL_RESEARCH',
                        researchId: r.researchId,
                        targetStage: nextStage,
                        evidenceIds: [...r.requiredEvidenceIds],
                        crossVerified: true,
                        txId: `tx_ui_ch7_pr_${r.researchId}_${nextStage}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {r.researchId} ({st})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch7-quests-card">
            <h4>第七篇任务与实战（8主线 · 10支线 · 6隐藏 · Boss）</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {CH7_MAIN_QUESTS.map((q) => {
                const done = ch7.completedMainQuestIds.includes(q.questId);
                return (
                  <button
                    key={q.questId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch7-mq-${q.questId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH7_COMPLETE_MAIN_QUEST',
                        questId: q.questId,
                        txId: `tx_ui_ch7_mq_${q.questId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {q.questId} {done ? '✓' : ''}
                  </button>
                );
              })}
              {CH7_SIDE_QUESTS.map((sq) => {
                const done = ch7.completedSideQuestIds.includes(sq.questId);
                return (
                  <button
                    key={sq.questId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch7-sq-${sq.questId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH7_COMPLETE_SIDE_QUEST',
                        questId: sq.questId,
                        txId: `tx_ui_ch7_sq_${sq.questId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {sq.questId} {done ? '✓' : ''}
                  </button>
                );
              })}
              {CH7_HIDDEN_EVENTS.map((he) => {
                const done = ch7.triggeredHiddenEventIds.includes(he.eventId);
                return (
                  <button
                    key={he.eventId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch7-he-${he.eventId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH7_TRIGGER_HIDDEN_EVENT',
                        eventId: he.eventId,
                        txId: `tx_ui_ch7_he_${he.eventId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {he.eventId} {done ? '✓' : ''}
                  </button>
                );
              })}
              {CH7_BOSSES.map((b) => (
                <button
                  key={b.bossId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch7-boss-${b.bossId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH7_FIGHT_TARGET',
                      targetId: b.bossId,
                      isBoss: true,
                      txId: `tx_ui_ch7_boss_${b.bossId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  Boss {b.bossId} {ch7.clearedBossIds.includes(b.bossId) ? '✓' : ''}
                </button>
              ))}
              {CH7_REGULAR_MONSTERS.map((m) => (
                <button
                  key={m.monsterId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch7-mob-${m.monsterId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH7_FIGHT_TARGET',
                      targetId: m.monsterId,
                      isBoss: false,
                      txId: `tx_ui_ch7_mob_${m.monsterId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {m.monsterId}
                </button>
              ))}
            </div>
          </div>

          <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-ch7-optional-sinks">
            <h4>第七篇可选消费与重复事件（绝不锁死 T09/T10 突破 · 重复事件零稀缺产出）</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {CH7_OPTIONAL_SINKS.map((s) => (
                <button
                  key={s.sinkId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch7-sink-${s.sinkId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH7_SPEND_OPTIONAL_SINK',
                      sinkId: s.sinkId,
                      txId: `tx_ui_ch7_sink_${s.sinkId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {s.name} ({ch7.optionalSinkClaims[s.sinkId] ?? 0}/{s.maxClaims})
                </button>
              ))}
              {CH7_REPEATABLE_EVENTS.map((re) => (
                <button
                  key={re.eventId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch7-re-${re.eventId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH7_RUN_REPEATABLE_EVENT',
                      eventId: re.eventId,
                      cycleKey: `ui_${Date.now()}`,
                      txId: `tx_ui_ch7_re_${re.eventId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {re.name} (已巡游 {ch7.repeatableEventCounts[re.eventId] ?? 0})
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {activeChapterTab === 'ch6' && (
        <>
          <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-ch6-authority-summary">
            <h3>第六篇「真我唯一」实战探索工作台（CONTENT-06 · OPEN）</h3>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
              <div>
                进度：探索节点 {ch6.completedNodeIds.length}/64 · 主线 {ch6.completedMainQuestIds.length}/8 · 支线 {ch6.completedSideQuestIds.length}/10 · 隐藏事件 {ch6.triggeredHiddenEventIds.length}/6 · 权限 {vm.authorityTier} · 境界 {vm.realmStage} · 道果 {vm.daoFruit}
              </div>
              <div>
                真我试炼（问道）：{ch6.clearedTrueSelfTrialIds.length}/6 · 唯一证明 P06：{vm.proofStates.P06 ?? 'S0'} · DF_S07：{ch6.dfS07Claimed ? '已领取(+22)' : '未领取'} · DF_S08：{ch6.dfS08Claimed ? '已领取(+28)' : '未领取'} · 第六篇收束：{ch6.chapterClosed ? '已收束' : '进行中'}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {CH6_MAPS.map((m) => {
                const unlocked = ch6.unlockedMapIds.includes(m.mapId);
                const doneCount = ch6.completedNodeIds.filter((id) =>
                  CH6_EXPLORATION_NODES.some((n) => n.nodeId === id && n.mapId === m.mapId)
                ).length;
                const isActive = ch6ActiveMapId === m.mapId;
                return (
                  <button
                    key={m.mapId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch6-map-${m.mapId}`}
                    style={{ fontWeight: isActive ? 700 : 400 }}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH6_ENTER_MAP',
                        mapId: m.mapId as V13Ch6MapId,
                        txId: `tx_ui_ch6_map_${m.mapId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {m.mapId}「{m.name}」({doneCount}/{m.nodeCount}){unlocked ? '' : ' [待前置]'}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch6-dfs07"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH6_CLAIM_DAO_FRUIT_DF_S07',
                    txId: `tx_ui_ch6_dfs07_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                领取 DF_S07 (+22道果 → 176)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch6-t07"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH6_PERFORM_T07_BREAKTHROUGH',
                    txId: `tx_ui_ch6_t07_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                突破至 T07 唯我独尊
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch6-q9"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH6_UNLOCK_Q9',
                    txId: `tx_ui_ch6_q9_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                晋升 Q9 权限
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch6-p06"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH6_COMPLETE_PROOF_P06',
                    txId: `tx_ui_ch6_p06_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                完成唯一证明 P06 (S2)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch6-dfs08"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH6_CLAIM_DAO_FRUIT_DF_S08',
                    txId: `tx_ui_ch6_dfs08_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                领取 DF_S08 (+28道果 → 204)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch6-t08"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH6_PERFORM_T08_BREAKTHROUGH',
                    txId: `tx_ui_ch6_t08_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                突破至 T08 真我唯一
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch6-close"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH6_CLOSE_CHAPTER',
                    txId: `tx_ui_ch6_close_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                收束第六篇闭环
              </button>
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch6-nodes-card">
            <h3>{ch6ActiveMap.mapId}「{ch6ActiveMap.name}」探索节点 ({ch6MapNodes.length})</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {ch6MapNodes.map((n) => {
                const done = ch6.completedNodeIds.includes(n.nodeId);
                return (
                  <button
                    key={n.nodeId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch6-node-${n.nodeId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH6_EXPLORE_NODE',
                        nodeId: n.nodeId,
                        txId: `tx_ui_ch6_node_${n.nodeId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}{n.nodeId} {n.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch6-quests-card">
            <h3>主线 / 支线 / 隐藏 / 重复事件</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {ch6MapMainQuests.map((q) => {
                const done = ch6.completedMainQuestIds.includes(q.questId);
                return (
                  <button
                    key={q.questId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch6-mq-${q.questId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH6_COMPLETE_MAIN_QUEST',
                        questId: q.questId,
                        txId: `tx_ui_ch6_mq_${q.questId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}{q.questId} {q.title}
                  </button>
                );
              })}
              {ch6MapSideQuests.map((q) => {
                const done = ch6.completedSideQuestIds.includes(q.questId);
                return (
                  <button
                    key={q.questId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch6-sq-${q.questId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH6_COMPLETE_SIDE_QUEST',
                        questId: q.questId,
                        txId: `tx_ui_ch6_sq_${q.questId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}{q.questId} {q.title}
                  </button>
                );
              })}
              {ch6MapHiddenEvents.map((e) => {
                const done = ch6.triggeredHiddenEventIds.includes(e.eventId);
                return (
                  <button
                    key={e.eventId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch6-he-${e.eventId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH6_TRIGGER_HIDDEN_EVENT',
                        eventId: e.eventId,
                        txId: `tx_ui_ch6_he_${e.eventId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}{e.eventId} {e.title}
                  </button>
                );
              })}
              {ch6MapRepeatEvents.map((e) => (
                <button
                  key={e.eventId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch6-re-${e.eventId}`}
                  onClick={() => {
                    const nextCycle = repeatCycle + 1;
                    setRepeatCycle(nextCycle);
                    onDispatchAction({
                      type: 'CH6_RUN_REPEATABLE_EVENT',
                      eventId: e.eventId,
                      cycleKey: `ui_c${nextCycle}`,
                      txId: `tx_ui_ch6_re_${e.eventId}_${Date.now()}`,
                      timestamp: Date.now(),
                    });
                  }}
                >
                  {e.eventId} {e.title}
                </button>
              ))}
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch6-combat-card">
            <h3>第六篇战斗与真我试炼 ({ch6MapMonsters.length} 常规 / {ch6MapBosses.length} Boss)</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {ch6MapMonsters.map((m) => (
                <button
                  key={m.monsterId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch6-mob-${m.monsterId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH6_FIGHT_TARGET',
                      targetId: m.monsterId,
                      txId: `tx_ui_ch6_mob_${m.monsterId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  挑战 {m.name} ({m.tier})
                </button>
              ))}
              {ch6MapBosses.map((b) => (
                <button
                  key={b.bossId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch6-boss-${b.bossId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH6_FIGHT_TARGET',
                      targetId: b.bossId,
                      txId: `tx_ui_ch6_boss_${b.bossId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  首领 {b.bossId} {b.name}
                </button>
              ))}
              {V13_SIX_TRUE_SELF_TRIALS.map((t) => {
                const cleared = ch6.clearedTrueSelfTrialIds.includes(t.trialId);
                return (
                  <button
                    key={t.trialId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch6-ts-${t.trialId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH6_RUN_TRUE_SELF_TRIAL',
                        trialId: t.trialId,
                        difficulty: '问道',
                        txId: `tx_ui_ch6_ts_${t.trialId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {cleared ? '✓ ' : ''}{t.trialId}「{t.name}」(问道)
                  </button>
                );
              })}
              {CH6_OPTIONAL_SINKS.map((s) => {
                const claimed = (ch6.optionalSinkClaims?.[s.sinkId] ?? 0) > 0;
                return (
                <button
                  key={s.sinkId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch6-sink-${s.sinkId}`}
                  disabled={claimed}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH6_CLAIM_OPTIONAL_SINK',
                      sinkId: s.sinkId,
                      txId: `tx_ui_ch6_sink_${s.sinkId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {claimed ? '✓ ' : ''}{s.name}
                </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {activeChapterTab === 'ch5' && (
        <>
          <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-ch5-authority-summary">
            <h3>第五篇「诸世之外」实战探索工作台（CONTENT-05 · OPEN）</h3>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
              <div>
                进度：探索节点 {ch5.completedNodeIds.length}/56 · 主线 {ch5.completedMainQuestIds.length}/8 · 支线 {ch5.completedSideQuestIds.length}/10 · 隐藏事件 {ch5.triggeredHiddenEventIds.length}/5 · 权限 {vm.authorityTier} · 境界 {vm.realmStage} · 道果 {vm.daoFruit}
              </div>
              <div>
                存在感（XIII-18 局部探索机制）：{ch5.existenceStability}/100（{ch5StabilityEval.label} · 探索效率修正 -{ch5StabilityEval.explorationEfficiencyPenaltyPct}% · 战斗无跨图惩罚） · 虚无锚点 ANCHOR-03：L{vm.anchorLevels['ANCHOR-03'] ?? 0} · 存在证明 P04：{vm.proofStates.P04 ?? 'S0'} · DF_S06 印记：{ch5.dfS06Claimed ? '3/3（已领取）' : '未领取'} · 第五篇收束：{ch5.chapterClosed ? '已收束' : '进行中'}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {CH5_MAPS.map((m) => {
                const unlocked = ch5.unlockedMapIds.includes(m.mapId);
                const doneCount = ch5.completedNodeIds.filter((id) =>
                  CH5_EXPLORATION_NODES.some((n) => n.nodeId === id && n.mapId === m.mapId)
                ).length;
                const isActive = ch5ActiveMapId === m.mapId;
                return (
                  <button
                    key={m.mapId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch5-map-${m.mapId}`}
                    style={{ fontWeight: isActive ? 700 : 400 }}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH5_ENTER_MAP',
                        mapId: m.mapId as V13Ch5MapId,
                        txId: `tx_ui_ch5_map_${m.mapId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {m.mapId}「{m.name}」({doneCount}/{m.nodeBudget}){unlocked ? '' : ' [待前置]'}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-t05"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_PERFORM_T05_BREAKTHROUGH',
                    txId: `tx_ui_ch5_t05_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                突破至 T05 诸天道主
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-q8"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_UNLOCK_Q8_ANCHOR03_AUTH05',
                    txId: `tx_ui_ch5_q8_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                晋升 Q8 + 铸立 ANCHOR-03 + 解锁离世(AUTH-05)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-ws-void"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_SWITCH_WORLD_STATE',
                    targetWorldState: vm.currentWorldState === 'void' ? 'present' : 'void',
                    txId: `tx_ui_ch5_ws_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                切换界态：{vm.currentWorldState === 'void' ? '返回当世(present)' : '切入虚无(void)'}
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-recover-safe"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_RECOVER_EXISTENCE',
                    source: 'SAFE_NODE',
                    txId: `tx_ui_ch5_rec_safe_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                安全节点稳固存在感 (+30)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-recover-anchor"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_RECOVER_EXISTENCE',
                    source: 'ANCHOR_03',
                    txId: `tx_ui_ch5_rec_anchor_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                ANCHOR-03 稳固存在感
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-safe-evacuate"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_CRITICAL_SAFE_EVACUATE',
                    targetSafeMapId: 'XIII-17',
                    txId: `tx_ui_ch5_evac_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                安全撤离至 XIII-17（零成本）
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-p04"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_COMPLETE_PROOF_P04',
                    txId: `tx_ui_ch5_p04_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                完成存在证明 P04 (S2)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-dfs06"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_CLAIM_DAO_FRUIT_DF_S06',
                    txId: `tx_ui_ch5_dfs06_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                领取 DF_S06 (+28道果 → 154)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-t06"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_PERFORM_T06_BREAKTHROUGH',
                    txId: `tx_ui_ch5_t06_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                突破至 T06 虚无踏破
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-close"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_CLOSE_CHAPTER',
                    txId: `tx_ui_ch5_close_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                收束第五篇闭环
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-t07-blocked"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_ATTEMPT_T07_BREAKTHROUGH',
                    txId: `tx_ui_ch5_t07_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                校验 T07 封锁
              </button>
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch5-nodes-panel">
            <h3>{ch5ActiveMap.mapId}「{ch5ActiveMap.name}」探索节点 ({ch5MapNodes.length})</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {ch5MapNodes.map((n) => {
                const done = ch5.completedNodeIds.includes(n.nodeId);
                return (
                  <button
                    key={n.nodeId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch5-node-${n.nodeId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH5_EXPLORE_NODE',
                        nodeId: n.nodeId,
                        txId: `tx_ui_ch5_node_${n.nodeId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}{n.nodeId} {n.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch5-quests-panel">
            <h3>{ch5ActiveMap.mapId} 任务与事件</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {ch5MapMainQuests.map((q) => {
                const done = ch5.completedMainQuestIds.includes(q.questId);
                return (
                  <button
                    key={q.questId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch5-mq-${q.questId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH5_COMPLETE_MAIN_QUEST',
                        questId: q.questId,
                        txId: `tx_ui_ch5_mq_${q.questId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}[主线] {q.questId} {q.title}
                  </button>
                );
              })}
              {ch5MapSideQuests.map((q) => {
                const done = ch5.completedSideQuestIds.includes(q.questId);
                return (
                  <button
                    key={q.questId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch5-sq-${q.questId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH5_COMPLETE_SIDE_QUEST',
                        questId: q.questId,
                        txId: `tx_ui_ch5_sq_${q.questId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}[支线] {q.questId} {q.title}
                  </button>
                );
              })}
              {ch5MapHiddenEvents.map((e) => {
                const done = ch5.triggeredHiddenEventIds.includes(e.eventId);
                return (
                  <button
                    key={e.eventId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch5-he-${e.eventId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH5_TRIGGER_HIDDEN_EVENT',
                        eventId: e.eventId,
                        txId: `tx_ui_ch5_he_${e.eventId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}[隐藏] {e.eventId} {e.title}
                  </button>
                );
              })}
              {ch5MapRepeatEvents.map((e) => (
                <button
                  key={e.eventId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch5-re-${e.eventId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH5_RUN_REPEATABLE_EVENT',
                      eventId: e.eventId,
                      txId: `tx_ui_ch5_re_${e.eventId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  [可重复] {e.eventId} {e.title}
                </button>
              ))}
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch5-combat-panel">
            <h3>{ch5ActiveMap.mapId} 首领与怪物实战</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {ch5MapBosses.map((b) => {
                const cleared = (ch5.defeatedBossCounts[b.bossId] ?? 0) > 0;
                return (
                  <button
                    key={b.bossId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch5-boss-${b.bossId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH5_FIGHT_TARGET',
                        targetId: b.bossId,
                        txId: `tx_ui_ch5_boss_${b.bossId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {cleared ? '✓ ' : ''}[首领] {b.bossId} {b.name}
                  </button>
                );
              })}
              {ch5MapMonsters.map((m) => (
                <button
                  key={m.monsterId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch5-mob-${m.monsterId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH5_FIGHT_TARGET',
                      targetId: m.monsterId,
                      txId: `tx_ui_ch5_mob_${m.monsterId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  [{m.tier}] {m.name}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch5-offline-settle"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH5_SETTLE_OFFLINE_AUTO',
                    elapsedMs: 3_600_000,
                    strategy: selectedStrategy,
                    mapId: ch5ActiveMapId,
                    txId: `tx_ui_ch5_off_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                第五篇离线结算（安全存在感底线≥40）
              </button>
              {CH5_OPTIONAL_SINKS.map((sink) => (
                <button
                  key={sink.sinkId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch5-sink-${sink.sinkId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH5_PURCHASE_OPTIONAL_SINK',
                      sinkId: sink.sinkId,
                      txId: `tx_ui_ch5_sink_${sink.sinkId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  可选收藏：{sink.name}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {activeChapterTab === 'ch4' && (
        <>
          <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-ch4-authority-summary">
            <h3>第四篇「大道尽头」实战探索工作台（CONTENT-04 · OPEN）</h3>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
              <div>
                进度：探索节点 {ch4.completedNodeIds.length}/64 · 主线 {ch4.completedMainQuestIds.length}/8 · 支线 {ch4.completedSideQuestIds.length}/11 · 隐藏事件 {ch4.triggeredHiddenEventIds.length}/5 · 权限 {vm.authorityTier} · 境界 {vm.realmStage} · 道果 {vm.daoFruit}
              </div>
              <div>
                大道证明 P01：{vm.proofStates.P01 ?? 'S0'} · DF_S05 印记：{ch4.dfS05SubItemsCompleted.length}/4 · 无道压制：{ch4.suppressionStackCount}/3（已恢复 {ch4.suppressionRecoveredCount} 次） · 第四篇收束：{ch4.chapterClosed ? '已收束' : '进行中'}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {CH4_OFFICIAL_MAPS.map((m) => {
                const unlocked = ch4.unlockedMapIds.includes(m.mapId);
                const doneCount = ch4.completedNodeIds.filter((id) =>
                  CH4_EXPLORATION_NODES.some((n) => n.nodeId === id && n.mapId === m.mapId)
                ).length;
                const isActive = ch4ActiveMapId === m.mapId;
                return (
                  <button
                    key={m.mapId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch4-map-${m.mapId}`}
                    style={{ fontWeight: isActive ? 700 : 400 }}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH4_ENTER_MAP',
                        mapId: m.mapId as V13Ch4MapId,
                        txId: `tx_ui_ch4_map_${m.mapId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {m.mapId}「{m.name}」({doneCount}/{m.nodeBudget}){unlocked ? '' : ' [待前置]'}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch4-grant-q6"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH4_COMPLETE_DAO_CONSTRUCT_Q6',
                    txId: `tx_ui_ch4_q6_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                大道构筑仪坛 (Q6 + 九大道 + CT-B04)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch4-unlock-fusion"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH4_UNLOCK_FUSION_HALL',
                    txId: `tx_ui_ch4_fusion_unlock_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                激活三千大道融合台
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch4-recover-suppression"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH4_RECOVER_SUPPRESSION',
                    txId: `tx_ui_ch4_rec_sup_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                净化无道压制 ({ch4.suppressionStackCount}/3)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch4-auth01-a2"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH4_COMPLETE_SUPPRESSION_TRIAL_AUTH01_A2',
                    txId: `tx_ui_ch4_a2_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                无道试炼 (斩道 A2 资格)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch4-grant-q7"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH4_COMPLETE_DAO_END_TRIAL_Q7',
                    txId: `tx_ui_ch4_q7_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                大道终焉试炼 (Q7 + 斩道 A4 资格)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch4-p01-s1"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH4_ADVANCE_PROOF_P01',
                    targetState: 'S1',
                    txId: `tx_ui_ch4_p01_s1_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                推进 P01→S1
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch4-p01-s2"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH4_ADVANCE_PROOF_P01',
                    targetState: 'S2',
                    txId: `tx_ui_ch4_p01_s2_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                推进 P01→S2
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch4-claim-dfs05"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH4_CLAIM_DAO_FRUIT_DF_S05',
                    txId: `tx_ui_ch4_dfs05_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                领取 DF_S05 道果 (+28)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch4-attempt-t05"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH4_ATTEMPT_T05_BREAKTHROUGH',
                    txId: `tx_ui_ch4_t05_block_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                检验 T05 突破封锁 (CONTENT-05)
              </button>
            </div>
          </div>

          <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-ch4-nodes-panel">
            <h3>{ch4ActiveMap.mapId}「{ch4ActiveMap.name}」探索节点 ({ch4MapNodes.length})</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {ch4MapNodes.map((n) => {
                const done = ch4.completedNodeIds.includes(n.nodeId);
                return (
                  <button
                    key={n.nodeId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch4-node-${n.nodeId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH4_EXPLORE_NODE',
                        nodeId: n.nodeId,
                        txId: `tx_ui_ch4_node_${n.nodeId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}{n.nodeId} {n.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch4-quests-panel">
            <h3>当前地图主线 / 支线 / 事件</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {ch4MapMainQuests.map((q) => {
                const done = ch4.completedMainQuestIds.includes(q.questId);
                return (
                  <button
                    key={q.questId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch4-mq-${q.questId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH4_COMPLETE_MAIN_QUEST',
                        questId: q.questId,
                        txId: `tx_ui_ch4_mq_${q.questId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}{q.questId} {q.title}
                  </button>
                );
              })}
              {ch4MapSideQuests.map((sq) => {
                const done = ch4.completedSideQuestIds.includes(sq.questId);
                return (
                  <button
                    key={sq.questId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch4-sq-${sq.questId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH4_COMPLETE_SIDE_QUEST',
                        questId: sq.questId,
                        txId: `tx_ui_ch4_sq_${sq.questId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}{sq.questId} {sq.title}
                  </button>
                );
              })}
              {ch4MapHiddenEvents.map((he) => {
                const done = ch4.triggeredHiddenEventIds.includes(he.eventId);
                return (
                  <button
                    key={he.eventId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch4-he-${he.eventId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH4_TRIGGER_HIDDEN_EVENT',
                        eventId: he.eventId,
                        txId: `tx_ui_ch4_he_${he.eventId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? '✓ ' : ''}{he.eventId} {he.title}
                  </button>
                );
              })}
              {ch4MapRepeatEvents.map((re) => (
                <button
                  key={re.eventId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch4-re-${re.eventId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH4_RUN_REPEATABLE_EVENT',
                      eventId: re.eventId,
                      txId: `tx_ui_ch4_re_${re.eventId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {re.eventId} {re.title} ({ch4.repeatableEventCounts[re.eventId] ?? 0})
                </button>
              ))}
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch4-combat-panel">
            <h3>当前地图怪物与首领</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {ch4MapMonsters.map((m) => (
                <button
                  key={m.monsterId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch4-fight-${m.monsterId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH4_FIGHT_TARGET',
                      targetId: m.monsterId,
                      txId: `tx_ui_ch4_m_${m.monsterId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {m.name} [{m.tierLabel}] ({ch4.defeatedMonsterCounts[m.monsterId] ?? 0})
                </button>
              ))}
              {ch4MapBosses.map((b) => (
                <button
                  key={b.bossId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch4-boss-${b.bossId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH4_FIGHT_TARGET',
                      targetId: b.bossId,
                      txId: `tx_ui_ch4_b_${b.bossId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  挑战首领 {b.bossId}「{b.name}」({ch4.defeatedBossCounts[b.bossId] ?? 0})
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {CH4_OPTIONAL_SINKS.map((s) => (
                <button
                  key={s.sinkId}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch4-sink-${s.sinkId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH4_PURCHASE_OPTIONAL_SINK',
                      sinkId: s.sinkId,
                      txId: `tx_ui_ch4_sink_${s.sinkId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  收藏：{s.name} ({ch4.optionalSinkPurchases[s.sinkId] ?? 0})
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {activeChapterTab === 'ch3' && (
        <>
          <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-ch3-authority-summary">
            <h3>第三篇「诸世因果」实战探索工作台（CONTENT-03 · OPEN）</h3>
            <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
              <div>
                进度：探索节点 {ch3.completedNodeIds.length}/64 · 主线 {ch3.completedMainQuestIds.length}/8 · 支线 {ch3.completedSideQuestIds.length}/12 · 隐藏事件 {ch3.triggeredHiddenEventIds.length}/6 · 权限 {vm.authorityTier} · 境界 {vm.realmStage} · 道果 {vm.daoFruit}
              </div>
              <div>
                因果锚点 ANCHOR-02：L{vm.anchorLevels['ANCHOR-02'] ?? 0} · 因果证明 P02：{vm.proofStates.P02 ?? 'S0'} · DF_S03 印记：{ch3.dfS03SubItemsCompleted.length}/4 · DF_S04 印记：{ch3.dfS04SubItemsCompleted.length}/2 · 后置试炼：{ch3.postReverseTimeTrialCompleted ? '已完成' : '未完成'}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {CH3_MAP_DEFINITIONS.map((m) => {
                const unlocked = ch3.unlockedMapIds.includes(m.mapId);
                const doneCount = ch3.completedNodeIds.filter((id) =>
                  CH3_EXPLORATION_NODES.some((n) => n.nodeId === id && n.mapId === m.mapId)
                ).length;
                const isActive = ch3ActiveMapId === m.mapId;
                return (
                  <button
                    key={m.mapId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch3-map-${m.mapId}`}
                    style={{ fontWeight: isActive ? 700 : 400 }}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH3_ENTER_MAP',
                        mapId: m.mapId as V13Ch3MapId,
                        txId: `tx_ch3_map_${m.mapId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {m.mapId} {m.name} ({doneCount}/{m.nodeCount}) {unlocked ? (isActive ? '●当前' : '✓可入') : '🔒'}
                  </button>
                );
              })}
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-probe-xiii-13"
                onClick={() =>
                  onDispatchAction({
                    type: 'ENTER_MAP',
                    mapId: 'XIII-13',
                    txId: `tx_probe_xiii13_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                探测 XIII-13 (CONTENT-04 锁)
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }} data-testid="v13-ch3-world-state-controls">
              {(['present', 'past', 'future'] as const).map((ws) => (
                <button
                  key={ws}
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch3-ws-${ws}`}
                  style={{ fontWeight: vm.currentWorldState === ws ? 700 : 400 }}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH2_SWITCH_WORLD_STATE',
                      targetWorldState: ws,
                      txId: `tx_ch3_ws_${ws}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  世界状态：{ws === 'present' ? '现世' : ws === 'past' ? '古界(过去)' : '未来投影'}
                  {vm.currentWorldState === ws ? ' ●' : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch3-nodes-panel">
            <h3>{ch3ActiveMap.mapId} {ch3ActiveMap.name} · 探索节点 ({ch3MapNodes.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
              {ch3MapNodes.map((n) => {
                const done = ch3.completedNodeIds.includes(n.nodeId);
                return (
                  <div
                    key={n.nodeId}
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: '0.8rem' }}
                  >
                    <div>
                      <div>
                        <strong>{n.name}</strong> [{n.category}]{n.onlineOnly ? ' ★在线' : ''}{n.mapId === 'XIII-12' && n.indexInMap >= 13 ? ' ★后置' : ''}
                      </div>
                      <div style={{ opacity: 0.8 }}>{n.summary}</div>
                    </div>
                    <button
                      type="button"
                      className="v13-btn"
                      data-testid={`v13-btn-ch3-explore-${n.nodeId}`}
                      disabled={done}
                      onClick={() =>
                        onDispatchAction({
                          type: 'CH3_EXPLORE_NODE',
                          nodeId: n.nodeId,
                          txId: `tx_ch3_node_${n.nodeId}_${Date.now()}`,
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

          <div className="v13-card" data-testid="v13-ch3-quests-panel">
            <h3>第三篇主线 / 支线 / 隐藏 / 重复事件</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
              {ch3MapMainQuests.map((q) => {
                const done = ch3.completedMainQuestIds.includes(q.questId);
                return (
                  <div key={q.questId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.8rem' }}>[主线] {q.title}</span>
                    <button
                      type="button"
                      className="v13-btn"
                      data-testid={`v13-btn-ch3-mq-${q.questId}`}
                      disabled={done}
                      onClick={() =>
                        onDispatchAction({
                          type: 'CH3_COMPLETE_MAIN_QUEST',
                          questId: q.questId,
                          txId: `tx_ch3_mq_${q.questId}_${Date.now()}`,
                          timestamp: Date.now(),
                        })
                      }
                    >
                      {done ? '已完成' : '提交主线'}
                    </button>
                  </div>
                );
              })}
              {ch3MapSideQuests.map((q) => {
                const done = ch3.completedSideQuestIds.includes(q.questId);
                return (
                  <div key={q.questId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.8rem' }}>[支线] {q.title}</span>
                    <button
                      type="button"
                      className="v13-btn"
                      data-testid={`v13-btn-ch3-sq-${q.questId}`}
                      disabled={done}
                      onClick={() =>
                        onDispatchAction({
                          type: 'CH3_COMPLETE_SIDE_QUEST',
                          questId: q.questId,
                          txId: `tx_ch3_sq_${q.questId}_${Date.now()}`,
                          timestamp: Date.now(),
                        })
                      }
                    >
                      {done ? '已完成' : '完成支线'}
                    </button>
                  </div>
                );
              })}
              {ch3MapHiddenEvents.map((e) => {
                const done = ch3.triggeredHiddenEventIds.includes(e.eventId);
                return (
                  <div key={e.eventId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.8rem' }}>[隐藏] {e.title}</span>
                    <button
                      type="button"
                      className="v13-btn"
                      data-testid={`v13-btn-ch3-he-${e.eventId}`}
                      disabled={done}
                      onClick={() =>
                        onDispatchAction({
                          type: 'CH3_TRIGGER_HIDDEN_EVENT',
                          eventId: e.eventId,
                          txId: `tx_ch3_he_${e.eventId}_${Date.now()}`,
                          timestamp: Date.now(),
                        })
                      }
                    >
                      {done ? '已触发' : '触发隐藏'}
                    </button>
                  </div>
                );
              })}
              {ch3MapRepeatEvents.map((e) => (
                <div key={e.eventId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: '0.8rem' }}>[重复] {e.title}</span>
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch3-re-${e.eventId}`}
                    onClick={() => {
                      const nextCycle = repeatCycle + 1;
                      setRepeatCycle(nextCycle);
                      onDispatchAction({
                        type: 'CH3_RUN_REPEATABLE_EVENT',
                        eventId: e.eventId,
                        cycleKey: `cycle_ch3_${nextCycle}`,
                        txId: `tx_ch3_re_${e.eventId}_${Date.now()}`,
                        timestamp: Date.now(),
                      });
                    }}
                  >
                    执行循环
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="v13-card" data-testid="v13-ch3-combat-panel">
            <h3>第三篇战斗（普通怪 / RB07～09 / 四阶段 CB03）</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
              {ch3MapMonsters.map((m) => (
                <div key={m.monsterId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: '0.8rem' }}>
                    [{m.tier}] {m.name} (HP {m.hp})
                  </span>
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch3-fight-${m.monsterId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH3_FIGHT_TARGET',
                        targetId: m.monsterId,
                        isBoss: false,
                        txId: `tx_ch3_mon_${m.monsterId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    讨伐
                  </button>
                </div>
              ))}
              {ch3MapBosses.map((b) => {
                const cleared = vm.bossFirstClear.includes(b.bossId);
                return (
                  <div key={b.bossId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                      [首领 {b.bossId}] {b.name} ({b.phases.length}阶段 · {cleared ? '已首胜' : '未首胜'})
                    </span>
                    <button
                      type="button"
                      className="v13-btn"
                      data-testid={`v13-btn-ch3-fight-${b.bossId}`}
                      onClick={() =>
                        onDispatchAction({
                          type: 'CH3_FIGHT_TARGET',
                          targetId: b.bossId,
                          isBoss: true,
                          txId: `tx_ch3_boss_${b.bossId}_${Date.now()}`,
                          timestamp: Date.now(),
                        })
                      }
                    >
                      挑战 {b.bossId}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-ch3-milestones-panel">
            <h3>第三篇核心里程碑（Q4 / P02 / Q5 / DF_S03 / T03 / 后置逆岁试炼 / DF_S04 / T04）与可选消耗</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch3-q4"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH3_INIT_CAUSAL_TREE_Q4',
                    txId: `tx_ch3_q4_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                激活因果树并晋升 Q4
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch3-p02-s1"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH3_ADVANCE_PROOF_P02',
                    targetState: 'S1',
                    txId: `tx_ch3_p02_s1_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                凝聚因果证明 P02→S1
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch3-p02-s2"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH3_ADVANCE_PROOF_P02',
                    targetState: 'S2',
                    txId: `tx_ch3_p02_s2_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                补完因果证明 P02→S2
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch3-q5"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH3_COMPLETE_CONVERGE_Q5',
                    txId: `tx_ch3_q5_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                因果收束并晋升 Q5
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch3-df-s03"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH3_CLAIM_DAO_FRUIT_DF_S03',
                    txId: `tx_ch3_dfs03_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                领取道果 DF_S03 (+26→78)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch3-bt-t03"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH3_EXECUTE_T03_BREAKTHROUGH',
                    txId: `tx_ch3_t03_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                突破 T03「超脱二重·断因」
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch3-post-trial"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH3_COMPLETE_POST_REVERSE_TRIAL',
                    txId: `tx_ch3_post_trial_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                完成 XIII-12 后置逆岁试炼
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch3-df-s04"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH3_CLAIM_DAO_FRUIT_DF_S04',
                    txId: `tx_ch3_dfs04_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                领取道果 DF_S04 (+20→98)
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch3-bt-t04"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH3_EXECUTE_T04_BREAKTHROUGH',
                    txId: `tx_ch3_t04_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                突破 T04「超脱三重·逆岁」
              </button>
              <button
                type="button"
                className="v13-btn"
                data-testid="v13-btn-ch3-offline"
                onClick={() =>
                  onDispatchAction({
                    type: 'CH3_SETTLE_OFFLINE_AUTO',
                    nowMs: Date.now() + 8 * 3600 * 1000,
                    strategy: selectedStrategy,
                    txId: `tx_ch3_off_${Date.now()}`,
                  })
                }
              >
                结算第三篇离线探索 (8h)
              </button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {CH3_OPTIONAL_SINKS.map((s) => {
                const done = (ch3.optionalSinkPurchases[s.sinkId] ?? 0) >= 1;
                return (
                  <button
                    key={s.sinkId}
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-ch3-sink-${s.sinkId}`}
                    disabled={done}
                    onClick={() =>
                      onDispatchAction({
                        type: 'CH3_PURCHASE_OPTIONAL_SINK',
                        sinkId: s.sinkId,
                        txId: `tx_ch3_sink_${s.sinkId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    {done ? `已购 ${s.name}` : `${s.name} (${s.costDaoOrigin}道源)`}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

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
                } else if (c.stageId === 'CONTENT-03') {
                  setActiveChapterTab('ch3');
                  onDispatchAction({
                    type: 'CH3_ENTER_MAP',
                    mapId: c.mapIds[0] as V13Ch3MapId,
                    txId: `tx_ui_enter_${c.mapIds[0]}_${Date.now()}`,
                    timestamp: Date.now(),
                  });
                } else if (c.stageId === 'CONTENT-04') {
                  setActiveChapterTab('ch4');
                  onDispatchAction({
                    type: 'CH4_ENTER_MAP',
                    mapId: c.mapIds[0] as V13Ch4MapId,
                    txId: `tx_ui_enter_${c.mapIds[0]}_${Date.now()}`,
                    timestamp: Date.now(),
                  });
                } else if (c.stageId === 'CONTENT-05') {
                  setActiveChapterTab('ch5');
                  onDispatchAction({
                    type: 'CH5_ENTER_MAP',
                    mapId: c.mapIds[0] as V13Ch5MapId,
                    txId: `tx_ui_enter_${c.mapIds[0]}_${Date.now()}`,
                    timestamp: Date.now(),
                  });
                } else if (c.stageId === 'CONTENT-06') {
                  setActiveChapterTab('ch6');
                  onDispatchAction({
                    type: 'CH6_ENTER_MAP',
                    mapId: c.mapIds[0] as V13Ch6MapId,
                    txId: `tx_ui_enter_${c.mapIds[0]}_${Date.now()}`,
                    timestamp: Date.now(),
                  });
                } else if (c.stageId === 'CONTENT-07') {
                  setActiveChapterTab('ch7');
                  onDispatchAction({
                    type: 'CH7_ENTER_MAP',
                    mapId: c.mapIds[0],
                    txId: `tx_ui_enter_${c.mapIds[0]}_${Date.now()}`,
                    timestamp: Date.now(),
                  });
                } else if (c.stageId === 'CONTENT-08') {
                  setActiveChapterTab('ch8');
                  onDispatchAction({
                    type: 'CH8_ENTER_MAP',
                    mapId: c.mapIds[0] as V13Ch8MapId,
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
      {v13State && (
        <V13Ch9HiddenMapsPanel v13={v13State} onDispatchAction={onDispatchAction} />
      )}
    </div>
  );
};
